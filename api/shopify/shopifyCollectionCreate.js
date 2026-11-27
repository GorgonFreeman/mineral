// https://shopify.dev/docs/api/admin-graphql/latest/mutations/collectionCreate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const collectionInputValidator = (collectionInput) => valueProvided(collectionInput?.title);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['collectionInput', collectionInputValidator],
]);

const defaultReturnCollectionAttrs = 'id title handle';

const shopifyCollectionCreate = async (
  credsPayload,
  collectionInput,
  {
    apiVersion,
    returnCollectionAttrs = defaultReturnCollectionAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    collectionInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'collectionCreate',
    {
      mutationVariables: {
        collection: {
          type: 'CollectionCreateInput!',
          value: collectionInput,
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
  shopifyCollectionCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyCollectionCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "collectionInput": {
      "title": "API test collection"
    }
  }'
*/