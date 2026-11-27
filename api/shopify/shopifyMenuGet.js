// https://shopify.dev/docs/api/admin-graphql/latest/queries/menu
// https://shopify.dev/docs/api/admin-graphql/latest/queries/menus

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyGetSingle } = require('./shopifyGetSingle');
const { shopifyMenusGet } = require('./shopifyMenusGet');
const {
  defaultMenuAttrs,
  menuIdentifierValidator,
} = require('./shopifyMenu.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['menuIdentifier', menuIdentifierValidator],
]);

const shopifyMenuGet = async (
  credsPayload,
  menuIdentifier,
  {
    apiVersion,
    attrs = defaultMenuAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    menuIdentifier,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const {
    menuId,
    handle,
  } = menuIdentifier;

  if (menuId) {
    return shopifyGetSingle(
      credsPayload,
      'menu',
      menuId,
      {
        apiVersion,
        attrs,
      },
    );
  }

  const listResponse = await shopifyMenusGet(credsPayload, {
    apiVersion,
    attrs,
    limit: 25,
    queries: [ handle ],
  });

  if (!listResponse?.ok) {
    return listResponse;
  }

  const menu = listResponse.data?.find((row) => row.handle === handle);
  if (!menu) {
    return {
      ok: false,
      errors: [ `No menu found with handle "${ handle }".` ],
    };
  }

  return {
    ok: true,
    data: menu,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyMenuGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyMenuGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "menuIdentifier": { "handle": "main-menu" }
  }'

curl -X POST "http://localhost:8000/shopifyMenuGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "menuIdentifier": { "menuId": "106095280200" }
  }'
*/