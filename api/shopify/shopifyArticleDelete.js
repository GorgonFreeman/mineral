// https://shopify.dev/docs/api/admin-graphql/latest/mutations/articleDelete

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['articleId'],
]);

const shopifyArticleDeleteSingle = async (
  credsPayload,
  articleId,
  {
    apiVersion,
    returnSchema = 'deletedArticleId',
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'articleDelete',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/Article/${ articleId }`,
        },
      },
      returnSchema,
      apiVersion,
    },
  );
};

const shopifyArticleDelete = async (
  credsPayload,
  articleId,
  {
    queueRunOptions,
    apiVersion,
    returnSchema = 'deletedArticleId',
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    articleId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    articleId,
    shopifyArticleDeleteSingle,
    (articleIdItem) => ({
      args: [credsPayload, articleIdItem, { apiVersion, returnSchema }],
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
  shopifyArticleDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyArticleDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "articleId": "959752435"
  }'
*/