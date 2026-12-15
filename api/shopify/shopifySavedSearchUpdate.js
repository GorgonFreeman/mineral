// https://shopify.dev/docs/api/admin-graphql/latest/mutations/savedSearchUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['savedSearchId', valueProvided],
]);

const shopifySavedSearchUpdate = async (
  credsPayload,
  savedSearchId,
  {
    name,
    query,
    apiVersion,
    returnSchema = 'savedSearch { id legacyResourceId name query resourceType }',
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    savedSearchId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'savedSearchUpdate',
    {
      mutationVariables: {
        input: {
          type: 'SavedSearchUpdateInput!',
          value: {
            id: `gid://shopify/SavedSearch/${ savedSearchId }`,
            ...name !== undefined && { name },
            ...query !== undefined && { query },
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
  shopifySavedSearchUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifySavedSearchUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "savedSearchId": "3885484802120",
    "options": {
      "query": "fulfillment_status:unfulfilled"
    }
  }'
*/
