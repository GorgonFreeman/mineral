// https://shopify.dev/docs/api/admin-graphql/latest/mutations/discountCodeBasicUpdate
// https://shopify.dev/docs/api/admin-graphql/latest/input-objects/DiscountCodeBasicInput
// https://shopify.dev/docs/api/admin-graphql/latest/queries/codeDiscountNodeByCode

const { credsValidator } = require('../validators');
const {
  actionSingleOrMultiple,
  ArgsWarden,
  everyIfArray,
  gidToId,
  objHasAny,
  valueProvided,
} = require('../utils');
const { shopifyClient } = require('./shopify.utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const discountCodeIdentifierValidator = (discountCodeIdentifier) => objHasAny(
  discountCodeIdentifier,
  ['discountCodeId', 'discountCodeName'],
);

const basicCodeDiscountValidator = (basicCodeDiscount) => valueProvided(basicCodeDiscount)
  && typeof basicCodeDiscount === 'object';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['discountCodeIdentifier', (i) => everyIfArray(discountCodeIdentifierValidator, i)],
  ['basicCodeDiscount', basicCodeDiscountValidator],
]);

const defaultReturnAttrs = 'id';

const discountCodeIdFromIdentifier = async (
  credsPayload,
  discountCodeIdentifier,
  {
    apiVersion,
  } = {},
) => {

  const {
    discountCodeId,
    discountCodeName,
  } = discountCodeIdentifier;

  if (discountCodeId) {
    return {
      ok: true,
      data: discountCodeId,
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

const shopifyDiscountCodeUpdateBasicSingle = async (
  credsPayload,
  discountCodeIdentifier,
  basicCodeDiscount,
  {
    apiVersion,
    returnAttrs = defaultReturnAttrs,
  } = {},
) => {

  const idResponse = await discountCodeIdFromIdentifier(
    credsPayload,
    discountCodeIdentifier,
    { apiVersion },
  );
  if (!idResponse?.ok) {
    return idResponse;
  }

  const { data: discountCodeId } = idResponse;

  return shopifyMutationDo(
    credsPayload,
    'discountCodeBasicUpdate',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/DiscountCodeNode/${ discountCodeId }`,
        },
        basicCodeDiscount: {
          type: 'DiscountCodeBasicInput!',
          value: basicCodeDiscount,
        },
      },
      returnSchema: `codeDiscountNode { ${ returnAttrs } }`,
      apiVersion,
    },
  );
};

const shopifyDiscountCodeUpdateBasic = async (
  credsPayload,
  discountCodeIdentifier,
  basicCodeDiscount,
  {
    queueRunOptions,
    apiVersion,
    returnAttrs = defaultReturnAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    discountCodeIdentifier,
    basicCodeDiscount,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    discountCodeIdentifier,
    shopifyDiscountCodeUpdateBasicSingle,
    (discountCodeIdentifierItem) => ({
      args: [
        credsPayload,
        discountCodeIdentifierItem,
        basicCodeDiscount,
        { apiVersion, returnAttrs },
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
  shopifyDiscountCodeUpdateBasic,
  discountCodeIdentifierValidator,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyDiscountCodeUpdateBasic" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "discountCodeIdentifier": { "discountCodeId": "1730205712456" },
    "basicCodeDiscount": {
      "customerGets": {
        "value": {
          "percentage": 0.3
        }
      }
    }
  }'

curl -X POST "http://localhost:8000/shopifyDiscountCodeUpdateBasic" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "discountCodeIdentifier": { "discountCodeName": "ASH" },
    "basicCodeDiscount": {
      "customerGets": {
        "value": {
          "percentage": 0.3
        }
      }
    }
  }'
*/
