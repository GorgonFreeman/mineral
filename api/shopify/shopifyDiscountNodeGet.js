// https://shopify.dev/docs/api/admin-graphql/latest/queries/discountNode
// https://shopify.dev/docs/api/admin-graphql/latest/queries/codeDiscountNodeByCode

const { credsValidator } = require('../validators');
const {
  actionSingleOrMultiple,
  ArgsWarden,
  everyIfArray,
  gidToId,
  objHasAny,
} = require('../utils');
const { shopifyClient } = require('./shopify.utils');
const { shopifyGetSingle } = require('./shopifyGetSingle');

const defaultAttrs = 'id';

const discountNodeIdentifierValidator = (discountNodeIdentifier) => objHasAny(
  discountNodeIdentifier,
  ['discountNodeId', 'discountCodeName'],
);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['discountNodeIdentifier', (i) => everyIfArray(discountNodeIdentifierValidator, i)],
]);

const discountNodeIdFromIdentifier = async (
  credsPayload,
  discountNodeIdentifier,
  {
    apiVersion,
  } = {},
) => {

  const {
    discountNodeId,
    discountCodeName,
  } = discountNodeIdentifier;

  if (discountNodeId) {
    return {
      ok: true,
      data: discountNodeId,
    };
  }

  const lookupResponse = await shopifyClient.fetch({
    requestPayload: {
      method: 'post',
      body: {
        query: `
          query codeDiscountNodeByCode($code: String!) {
            codeDiscountNodeByCode(code: $code) {
              id
            }
          }
        `,
        variables: { code: discountCodeName },
      },
    },
    context: {
      credsPayload,
      apiVersion,
      resultPath: 'data.codeDiscountNodeByCode',
    },
  });

  if (!lookupResponse?.ok) {
    return lookupResponse;
  }

  const discountCodeNodeGid = lookupResponse?.data?.id;
  if (!discountCodeNodeGid) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: `Discount code not found: ${ discountCodeName }`,
      },
    };
  }

  return {
    ok: true,
    data: gidToId(discountCodeNodeGid),
  };
};

const shopifyDiscountNodeGetSingle = async (
  credsPayload,
  discountNodeIdentifier,
  {
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  const idResponse = await discountNodeIdFromIdentifier(
    credsPayload,
    discountNodeIdentifier,
    { apiVersion },
  );
  if (!idResponse?.ok) {
    return idResponse;
  }

  return shopifyGetSingle(
    credsPayload,
    'discountNode',
    idResponse.data,
    {
      apiVersion,
      attrs,
      // discountNode accepts DiscountCodeNode / DiscountAutomaticNode ids
      gidType: 'DiscountCodeNode',
    },
  );
};

const shopifyDiscountNodeGet = async (
  credsPayload,
  discountNodeIdentifier,
  {
    queueRunOptions,
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    discountNodeIdentifier,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    discountNodeIdentifier,
    shopifyDiscountNodeGetSingle,
    (discountNodeIdentifierItem) => ({
      args: [
        credsPayload,
        discountNodeIdentifierItem,
        { apiVersion, attrs },
      ],
    }),
    {
      ...(queueRunOptions ? { queueRunOptions } : {}),
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyDiscountNodeGet,
  discountNodeIdentifierValidator,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyDiscountNodeGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "discountNodeIdentifier": { "discountNodeId": "1730205712456" },
    "options": {
      "attrs": "id discount { ... on DiscountCodeBasic { title status } }"
    }
  }'

curl -X POST "http://localhost:8000/shopifyDiscountNodeGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "discountNodeIdentifier": { "discountCodeName": "ASH" },
    "options": {
      "attrs": "id discount { ... on DiscountCodeBasic { title status customerGets { value { ... on DiscountPercentage { percentage } } items { ... on DiscountCollections { collections(first: 10) { nodes { id handle } } } } } } }"
    }
  }'
*/
