// https://shopify.dev/docs/api/admin-graphql/latest/mutations/menuUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided, gidToId } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');
const {
  defaultReturnMenuAttrs,
  menuIdentifierValidator,
} = require('./shopifyMenu.utils');
const { shopifyMenuGet } = require('./shopifyMenuGet');

const menuItemsValidator = (items) => Array.isArray(items);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['menuIdentifier', menuIdentifierValidator],
  ['title', valueProvided],
  ['items', menuItemsValidator],
]);

const shopifyMenuUpdate = async (
  credsPayload,
  menuIdentifier,
  title,
  items,
  {
    handle,
    apiVersion,
    returnMenuAttrs = defaultReturnMenuAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    menuIdentifier,
    title,
    items,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  let {
    menuId,
    handle: identifierHandle,
  } = menuIdentifier;

  if (!menuId) {
    const menuResponse = await shopifyMenuGet(
      credsPayload,
      { handle: identifierHandle },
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
        errors: [ `No menu found with handle "${ identifierHandle }".` ],
      };
    }

    menuId = gidToId(menuResponse.data.id);
  }

  if (handle !== undefined) {
    const menuResponse = await shopifyMenuGet(
      credsPayload,
      { menuId },
      {
        apiVersion,
        attrs: 'isDefault',
      },
    );

    if (!menuResponse?.ok) {
      return menuResponse;
    }

    if (menuResponse.data?.isDefault) {
      return {
        ok: false,
        errors: [ 'Cannot change handle on a default menu.' ],
      };
    }
  }

  const mutationVariables = {
    id: {
      type: 'ID!',
      value: `gid://shopify/Menu/${ menuId }`,
    },
    title: {
      type: 'String!',
      value: title,
    },
    items: {
      type: '[MenuItemUpdateInput!]!',
      value: items,
    },
    ...handle !== undefined && {
      handle: {
        type: 'String',
        value: handle,
      },
    },
  };

  return shopifyMutationDo(
    credsPayload,
    'menuUpdate',
    {
      mutationVariables,
      returnSchema: `menu { ${ returnMenuAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyMenuUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyMenuUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "menuIdentifier": { "menuId": "106095280200" },
    "title": "Main menu",
    "items": []
  }'

curl -X POST "http://localhost:8000/shopifyMenuUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "menuIdentifier": { "handle": "megamenu-new-arrivals" },
    "title": "Megamenu - New Arrivals",
    "items": []
  }'
*/