// https://www.gotolstoy.com/openapi.json — products-service/searchProductsCursor

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { tolstoyPostGet, tolstoyPostGetter } = require('../tolstoy/tolstoyPostGet');
const {
  DEFAULT_PRODUCT_SEARCH_LIMIT,
  MAX_PRODUCT_SEARCH_LIMIT,
} = require('../tolstoy/tolstoy.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['appUrl'],
]);

const tolstoyProductsSearch = async (
  returnGetter,

  credsPayload,
  appUrl,
  {
    limit = DEFAULT_PRODUCT_SEARCH_LIMIT,
    cursor,
    searchTerm,
    filters,
    sortBy,
    sortDirection,
    publishedOnly,
    include,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    appUrl,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const body = {
    appUrl,
    limit: Math.min(limit, MAX_PRODUCT_SEARCH_LIMIT),
    ...(cursor && { cursor }),
    ...(searchTerm != null && { searchTerm }),
    ...(filters && { filters }),
    ...(sortBy && { sortBy }),
    ...(sortDirection && { sortDirection }),
    ...(publishedOnly !== undefined && { publishedOnly }),
    ...(include && { include }),
  };

  const getterArgs = [
    credsPayload,
    '/products-service/searchProductsCursor',
    'products',
    {
      body,
      ...getterOptions,
    },
  ];

  return returnGetter
    ? tolstoyPostGetter(...getterArgs)
    : tolstoyPostGet(...getterArgs);
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tolstoyProductsSearch: (...args) => tolstoyProductsSearch(false, ...args),
  tolstoyProductsSearcher: (...args) => tolstoyProductsSearch(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tolstoyProductsSearch" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tolstoy" },
    "appUrl": "white-fox-boutique-aus.myshopify.com",
    "options": {
      "searchTerm": "dress",
      "limit": 10
    }
  }'
*/