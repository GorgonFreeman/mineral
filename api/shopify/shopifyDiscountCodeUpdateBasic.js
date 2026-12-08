// https://shopify.dev/docs/api/admin-graphql/latest/mutations/discountCodeBasicUpdate
// https://shopify.dev/docs/api/admin-graphql/latest/input-objects/DiscountCodeBasicInput

const { credsValidator } = require('../validators');
const {
  actionSingleOrMultiple,
  ArgsWarden,
  everyIfArray,
  valueProvided,
} = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const basicCodeDiscountValidator = (basicCodeDiscount) => valueProvided(basicCodeDiscount)
  && typeof basicCodeDiscount === 'object';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['discountCodeId', (i) => everyIfArray(valueProvided, i)],
  ['basicCodeDiscount', basicCodeDiscountValidator],
]);

const defaultReturnAttrs = 'id';

const shopifyDiscountCodeUpdateBasicSingle = async (
  credsPayload,
  discountCodeId,
  basicCodeDiscount,
  {
    apiVersion,
    returnAttrs = defaultReturnAttrs,
  } = {},
) => {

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
  discountCodeId,
  basicCodeDiscount,
  {
    queueRunOptions,
    apiVersion,
    returnAttrs = defaultReturnAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    discountCodeId,
    basicCodeDiscount,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    discountCodeId,
    shopifyDiscountCodeUpdateBasicSingle,
    (discountCodeIdItem) => ({
      args: [
        credsPayload,
        discountCodeIdItem,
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
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyDiscountCodeUpdateBasic" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "discountCodeId": "1730205712456",
    "basicCodeDiscount": {
      "customerGets": {
        "value": {
          "percentage": 0.3
        }
      }
    }
  }'
*/
