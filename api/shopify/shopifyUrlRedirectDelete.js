// https://shopify.dev/docs/api/admin-graphql/latest/mutations/urlRedirectDelete

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['urlRedirectId'],
]);

const shopifyUrlRedirectDeleteSingle = async (
  credsPayload,
  urlRedirectId,
  {
    apiVersion,
    returnSchema = 'deletedUrlRedirectId',
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'urlRedirectDelete',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/UrlRedirect/${ urlRedirectId }`,
        },
      },
      returnSchema,
      apiVersion,
    },
  );
};

const shopifyUrlRedirectDelete = async (
  credsPayload,
  urlRedirectId,
  {
    queueRunOptions,
    apiVersion,
    returnSchema = 'deletedUrlRedirectId',
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    urlRedirectId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    urlRedirectId,
    shopifyUrlRedirectDeleteSingle,
    (urlRedirectIdItem) => ({
      args: [credsPayload, urlRedirectIdItem, { apiVersion, returnSchema }],
    }),
    {
      ...(queueRunOptions ? { queueRunOptions } : {}),
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyUrlRedirectDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyUrlRedirectDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "urlRedirectId": "905192165"
  }'
*/