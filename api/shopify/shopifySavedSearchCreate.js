// https://shopify.dev/docs/api/admin-graphql/latest/mutations/savedSearchCreate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['name', valueProvided],
  ['query', valueProvided],
  ['resourceType', valueProvided],
]);

const shopifySavedSearchCreate = async (
  credsPayload,
  name,
  query,
  resourceType, // e.g. ORDER, PRODUCT, CUSTOMER, DRAFT_ORDER, COLLECTION
  {
    apiVersion,
    returnSchema = 'savedSearch { id legacyResourceId name query resourceType }',
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    name,
    query,
    resourceType,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'savedSearchCreate',
    {
      mutationVariables: {
        input: {
          type: 'SavedSearchCreateInput!',
          value: {
            name,
            query,
            resourceType,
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
  shopifySavedSearchCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifySavedSearchCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "name": "Committed Contributors",
    "query": "fulfillment_status:unfulfilled",
    "resourceType": "ORDER"
  }'
*/
