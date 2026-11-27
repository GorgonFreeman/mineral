// https://shopify.dev/docs/api/admin-graphql/latest/queries/blog

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyGetSingle } = require('../shopify/shopifyGetSingle');

const defaultAttrs = 'id title handle';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  // TODO: accept blogIdentifier with expanded lookup options.
  ['blogId'],
]);

const shopifyBlogGet = async (
  credsPayload,
  blogId,
  {
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blogId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyGetSingle(
    credsPayload,
    'blog',
    blogId,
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
  shopifyBlogGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyBlogGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "blogId": "389767568"
  }'
*/