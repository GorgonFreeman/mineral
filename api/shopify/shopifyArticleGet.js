// https://shopify.dev/docs/api/admin-graphql/latest/queries/article

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyGetSingle } = require('../shopify/shopifyGetSingle');

const defaultAttrs = 'id title handle blog { id handle }';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['articleId'],
]);

const shopifyArticleGet = async (
  credsPayload,
  articleId,
  {
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    articleId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyGetSingle(
    credsPayload,
    'article',
    articleId,
    {
      apiVersion,
      attrs,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyArticleGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyArticleGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "articleId": "959752435"
  }'
*/
