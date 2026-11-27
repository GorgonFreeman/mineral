// https://shopify.dev/docs/api/admin-graphql/latest/queries/urlRedirect

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyGetSingle } = require('../shopify/shopifyGetSingle');

const defaultAttrs = 'id path target';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['urlRedirectId'],
]);

const shopifyUrlRedirectGet = async (
  credsPayload,
  urlRedirectId,
  {
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    urlRedirectId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyGetSingle(
    credsPayload,
    'urlRedirect',
    urlRedirectId,
    {
      apiVersion,
      attrs,
      gidType: 'UrlRedirect',
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyUrlRedirectGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyUrlRedirectGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "urlRedirectId": "905192165"
  }'
*/