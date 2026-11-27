// https://shopify.dev/docs/api/admin-graphql/latest/mutations/menuDelete

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['menuId', valueProvided],
]);

const shopifyMenuDelete = async (
  credsPayload,
  menuId,
  {
    apiVersion,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    menuId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'menuDelete',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/Menu/${ menuId }`,
        },
      },
      returnSchema: 'deletedMenuId',
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyMenuDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyMenuDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "menuId": "302466007112"
  }'
*/