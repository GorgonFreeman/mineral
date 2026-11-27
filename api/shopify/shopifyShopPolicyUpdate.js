// https://shopify.dev/docs/api/admin-graphql/latest/mutations/shopPolicyUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, actionSingleOrMultiple, everyIfArray, objHasAny, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const shopPolicyInputValidator = (shopPolicyInput) => {
  return valueProvided(shopPolicyInput?.type)
    && objHasAny(shopPolicyInput, ['body']);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['shopPolicyInput', (i) => everyIfArray(shopPolicyInputValidator, i)],
]);

const defaultReturnShopPolicyAttrs = 'id title body type url';

const shopifyShopPolicyUpdateSingle = async (
  credsPayload,
  shopPolicyInput,
  {
    apiVersion,
    returnShopPolicyAttrs = defaultReturnShopPolicyAttrs,
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'shopPolicyUpdate',
    {
      mutationVariables: {
        shopPolicy: {
          type: 'ShopPolicyInput!',
          value: shopPolicyInput,
        },
      },
      returnSchema: `shopPolicy { ${ returnShopPolicyAttrs } }`,
      apiVersion,
    },
  );
};

const shopifyShopPolicyUpdate = async (
  credsPayload,
  shopPolicyInput,
  {
    queueRunOptions,
    apiVersion,
    returnShopPolicyAttrs = defaultReturnShopPolicyAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    shopPolicyInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    shopPolicyInput,
    shopifyShopPolicyUpdateSingle,
    (shopPolicyInputItem) => ({
      args: [
        credsPayload,
        shopPolicyInputItem,
        { apiVersion, returnShopPolicyAttrs },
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
  shopifyShopPolicyUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyShopPolicyUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "shopPolicyInput": {
      "type": "REFUND_POLICY",
      "body": "<p>Returns within 30 days.</p>"
    }
  }'
*/