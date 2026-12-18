// https://shopify.dev/docs/api/admin-graphql/latest/mutations/catalogContextUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['catalogId'],
]);

const shopifyCatalogContextUpdate = async (
  credsPayload,
  catalogId,
  {
    apiVersion,
    contextsToAdd,
    contextsToRemove,
    returnSchema = `
      catalog {
        id
        title
      }
    `.trim(),
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    catalogId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'catalogContextUpdate',
    {
      mutationVariables: {
        catalogId: {
          type: 'ID!',
          value: `gid://shopify/MarketCatalog/${ catalogId }`,
        },
        ...contextsToAdd && {
          contextsToAdd: {
            type: 'CatalogContextInput',
            value: contextsToAdd,
          },
        },
        ...contextsToRemove && {
          contextsToRemove: {
            type: 'CatalogContextInput',
            value: contextsToRemove,
          },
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
  shopifyCatalogContextUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyCatalogContextUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "catalogId": "30883414090",
    "options": {
      "contextsToAdd": { "marketIds": ["gid://shopify/Market/123"] }
    }
  }'
*/
