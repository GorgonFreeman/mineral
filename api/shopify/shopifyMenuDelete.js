// https://shopify.dev/docs/api/admin-graphql/latest/mutations/menuDelete

const { credsValidator } = require('../validators');
const { ArgsWarden, gidToId } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');
const { menuIdentifierValidator } = require('./shopifyMenu.utils');
const { shopifyMenuGet } = require('./shopifyMenuGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['menuIdentifier', menuIdentifierValidator],
]);

const shopifyMenuDelete = async (
  credsPayload,
  menuIdentifier,
  {
    apiVersion,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    menuIdentifier,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  let {
    menuId,
    handle,
  } = menuIdentifier;

  if (!menuId) {
    const menuResponse = await shopifyMenuGet(
      credsPayload,
      { handle },
      {
        apiVersion,
        attrs: 'id',
      },
    );

    if (!menuResponse?.ok) {
      return menuResponse;
    }

    if (!menuResponse.data?.id) {
      return {
        ok: false,
        errors: [ `No menu found with handle "${ handle }".` ],
      };
    }

    menuId = gidToId(menuResponse.data.id);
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
    "menuIdentifier": { "handle": "agent-api-probe-delete-me" }
  }'
*/