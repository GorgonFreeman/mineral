// https://shopify.dev/docs/api/admin-graphql/latest/mutations/collectionUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const updatePayloadValidator = (updatePayload) => valueProvided(updatePayload)
  && typeof updatePayload === 'object';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  // TODO: accept collectionIdentifier (id, handle, customId) like shopifyCollectionGet.
  ['collectionId'],
  ['updatePayload', updatePayloadValidator],
]);

const defaultReturnCollectionAttrs = 'id title handle';

const shopifyCollectionUpdate = async (
  credsPayload,
  collectionId,
  updatePayload,
  {
    apiVersion,
    returnCollectionAttrs = defaultReturnCollectionAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    collectionId,
    updatePayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'collectionUpdate',
    {
      mutationVariables: {
        collection: {
          type: 'CollectionUpdateInput!',
          value: {
            ...updatePayload,
            id: `gid://shopify/Collection/${ collectionId }`,
          },
        },
      },
      returnSchema: `collection { ${ returnCollectionAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyCollectionUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyCollectionUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "collectionId": "279980277832",
    "updatePayload": {
      "title": "Updated collection title"
    }
  }'
*/