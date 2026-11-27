// https://shopify.dev/docs/api/admin-graphql/latest/mutations/urlRedirectCreate

const { credsValidator } = require('../validators');
const { ArgsWarden, objHasAny } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const urlRedirectInputValidator = (urlRedirectInput) => {
  return objHasAny(urlRedirectInput, ['path', 'target']);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['urlRedirectInput', urlRedirectInputValidator],
]);

const defaultReturnUrlRedirectAttrs = 'id path target';

const shopifyUrlRedirectCreate = async (
  credsPayload,
  urlRedirectInput,
  {
    apiVersion,
    returnUrlRedirectAttrs = defaultReturnUrlRedirectAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    urlRedirectInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'urlRedirectCreate',
    {
      mutationVariables: {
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
  shopifyUrlRedirectCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyUrlRedirectCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "urlRedirectInput": {
      "path": "/old-path",
      "target": "/new-path"
    }
  }'
*/