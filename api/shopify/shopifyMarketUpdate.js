// https://shopify.dev/docs/api/admin-graphql/latest/mutations/marketUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['marketId'],
  ['input'],
]);

const shopifyMarketUpdate = async (
  credsPayload,
  marketId,
  input,
  {
    apiVersion,
    returnSchema = `
      market {
        id
        name
      }
    `.trim(),
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    marketId,
    input,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'marketUpdate',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/Market/${ marketId }`,
        },
        input: {
          type: 'MarketUpdateInput!',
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
  shopifyMarketUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyMarketUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "marketId": "17305075786",
    "input": {
      "conditions": { "conditionsToDelete": { "regionsCondition": { "regions": [{ "countryCode": "NO" }] } } }
    }
  }'
*/
