// https://shopify.dev/docs/api/admin-graphql/latest/mutations/menuUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');
const { defaultReturnMenuAttrs } = require('./shopifyMenu.utils');

const menuItemsValidator = (items) => Array.isArray(items);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['menuId', valueProvided],
  ['title', valueProvided],
  ['items', menuItemsValidator],
]);

const shopifyMenuUpdate = async (
  credsPayload,
  menuId,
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
    menuId,
    title,
    items,
  });
  if (rejectResponse) {
    return rejectResponse;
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
  };

  if (handle !== undefined) {
    mutationVariables.handle = {
      type: 'String',
      value: handle,
    };
  }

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
    "menuId": "106095280200",
    "title": "Main menu",
    "items": []
  }'
*/