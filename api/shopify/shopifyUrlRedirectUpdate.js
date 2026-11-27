// https://shopify.dev/docs/api/admin-graphql/latest/mutations/urlRedirectUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, objHasAny } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const urlRedirectInputValidator = (urlRedirectInput) => {
  return objHasAny(urlRedirectInput, ['path', 'target']);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['urlRedirectId'],
  ['urlRedirectInput', urlRedirectInputValidator],
]);

const defaultReturnUrlRedirectAttrs = 'id path target';

const shopifyUrlRedirectUpdate = async (
  credsPayload,
  urlRedirectId,
  urlRedirectInput,
  {
    apiVersion,
    returnUrlRedirectAttrs = defaultReturnUrlRedirectAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    urlRedirectId,
    urlRedirectInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'urlRedirectUpdate',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/UrlRedirect/${ urlRedirectId }`,
        },
        urlRedirect: {
          type: 'UrlRedirectInput!',
          value: urlRedirectInput,
        },
      },
      returnSchema: `urlRedirect { ${ returnUrlRedirectAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyUrlRedirectUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyUrlRedirectUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "urlRedirectId": "905192165",
    "urlRedirectInput": {
      "path": "/old-path",
      "target": "/updated-target"
    }
  }'
*/