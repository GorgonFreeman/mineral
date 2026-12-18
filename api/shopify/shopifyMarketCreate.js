// https://shopify.dev/docs/api/admin-graphql/latest/mutations/marketCreate

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['input'],
]);

const shopifyMarketCreate = async (
  credsPayload,
  input,
  {
    apiVersion,
    returnSchema = `
      market {
        id
        name
        handle
      }
    `.trim(),
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    input,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'marketCreate',
    {
      mutationVariables: {
        input: {
          type: 'MarketCreateInput!',
          value: input,
        },
      },
      returnSchema,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyMarketCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyMarketCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "input": {
      "name": "Norway & Switzerland",
      "status": "ACTIVE",
      "conditions": { "regionsCondition": { "regions": [{ "countryCode": "NO" }, { "countryCode": "CH" }] } },
      "priceInclusions": { "taxPricingStrategy": "ADD_TAXES_AT_CHECKOUT", "dutiesPricingStrategy": "ADD_DUTIES_AT_CHECKOUT" }
    }
  }'
*/
