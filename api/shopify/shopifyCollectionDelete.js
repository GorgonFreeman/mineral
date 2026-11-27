// https://shopify.dev/docs/api/admin-graphql/latest/mutations/collectionDelete

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  // TODO: accept collectionIdentifier (id, handle, customId) like shopifyCollectionGet.
  ['collectionId'],
]);

const shopifyCollectionDeleteSingle = async (
  credsPayload,
  collectionId,
  {
    apiVersion,
    returnSchema = 'deletedCollectionId',
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'collectionDelete',
    {
      mutationVariables: {
        input: {
          type: 'CollectionDeleteInput!',
          value: {
            id: `gid://shopify/Collection/${ collectionId }`,
          },
        },
      },
      returnSchema,
      apiVersion,
    },
  );
};

const shopifyCollectionDelete = async (
  credsPayload,
  collectionId,
  {
    queueRunOptions,
    apiVersion,
    returnSchema = 'deletedCollectionId',
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    collectionId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    collectionId,
    shopifyCollectionDeleteSingle,
    (collectionIdItem) => ({
      args: [credsPayload, collectionIdItem, { apiVersion, returnSchema }],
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
  shopifyCollectionDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyCollectionDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "collectionId": "279980277832"
  }'
*/