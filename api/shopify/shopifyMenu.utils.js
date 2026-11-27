// https://shopify.dev/docs/api/admin-graphql/latest/objects/menu
// https://shopify.dev/docs/api/admin-graphql/latest/input-objects/menuitemcreateinput

const { objHasAny } = require('../utils');

const menuIdentifierValidator = (menuIdentifier) => {
  return objHasAny(menuIdentifier, [
    'menuId',
    'handle',
  ]);
};

const defaultMenuAttrs = `
  id
  handle
  title
  isDefault
  items {
    id
    title
    url
    type
    resourceId
    tags
    items {
      id
      title
      url
      type
      resourceId
      tags
      items {
        id
        title
        url
        type
        resourceId
        tags
      }
    }
  }
`.trim();

const defaultReturnMenuAttrs = 'id handle title isDefault';

const resourceLinkedMenuItemTypes = new Set([
  'ARTICLE',
  'BLOG',
  'CATALOG',
  'COLLECTION',
  'COLLECTIONS',
  'CUSTOMER_ACCOUNT_PAGE',
  'FRONTPAGE',
  'METAOBJECT',
  'PAGE',
  'PRODUCT',
  'SEARCH',
  'SHOP_POLICY',
]);

const menuItemsToMutationInputs = (
  items,
  {
    omitResourceIds = false,
    includeItemIds = false,
  } = {},
) => {
  if (!Array.isArray(items)) {
    return [];
  }

  return items.map((item) => {
    const nestedItems = menuItemsToMutationInputs(item.items || [], {
      omitResourceIds,
      includeItemIds,
    });

    let type = item.type;
    if (omitResourceIds && resourceLinkedMenuItemTypes.has(type)) {
      type = 'HTTP';
    }

    const input = {
      title: item.title,
      type,
      ...(item.url ? { url: item.url } : {}),
      ...(item.tags?.length ? { tags: item.tags } : {}),
      items: nestedItems,
    };

    if (includeItemIds && item.id) {
      input.id = item.id;
    }

    if (!omitResourceIds && item.resourceId) {
      input.resourceId = item.resourceId;
    }

    return input;
  });
};

module.exports = {
  menuIdentifierValidator,
  defaultMenuAttrs,
  defaultReturnMenuAttrs,
  menuItemsToMutationInputs,
};