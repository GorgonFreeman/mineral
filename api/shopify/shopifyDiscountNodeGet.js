// https://shopify.dev/docs/api/admin-graphql/latest/queries/discountNode

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden, everyIfArray, valueProvided } = require('../utils');
const { shopifyGetSingle } = require('./shopifyGetSingle');

const defaultAttrs = 'id';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['discountNodeId', (i) => everyIfArray(valueProvided, i)],
]);

const shopifyDiscountNodeGetSingle = async (
  credsPayload,
  discountNodeId,
  {
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  return shopifyGetSingle(
    credsPayload,
    'discountNode',
    discountNodeId,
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
  discountNodeId,
  {
    queueRunOptions,
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    discountNodeId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    discountNodeId,
    shopifyDiscountNodeGetSingle,
    (discountNodeIdItem) => ({
      args: [
        credsPayload,
        discountNodeIdItem,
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
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyDiscountNodeGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "discountNodeId": "1730205712456",
    "options": {
      "attrs": "id discount { ... on DiscountCodeBasic { title status } }"
    }
  }'
*/
