// https://shopify.dev/docs/api/admin-graphql/latest/mutations/menuCreate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');
const { defaultReturnMenuAttrs } = require('./shopifyMenu.utils');

const menuItemsValidator = (items) => Array.isArray(items);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['title', valueProvided],
  ['handle', valueProvided],
  ['items', menuItemsValidator],
]);

const shopifyMenuCreate = async (
  credsPayload,
  title,
  handle,
  items,
  {
    apiVersion,
    returnMenuAttrs = defaultReturnMenuAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    title,
    handle,
    items,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'menuCreate',
    {
      mutationVariables: {
        title: {
          type: 'String!',
          value: title,
        },
        handle: {
          type: 'String!',
          value: handle,
        },
        items: {
          type: '[MenuItemCreateInput!]!',
          value: items,
        },
      },
      returnSchema: `menu { ${ returnMenuAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyMenuCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyMenuCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "title": "Sidebar",
    "handle": "sidebar-test",
    "items": [
      {
        "title": "Home",
        "type": "HTTP",
        "url": "/",
        "items": []
      }
    ]
  }'
*/