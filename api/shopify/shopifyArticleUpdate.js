// https://shopify.dev/docs/api/admin-graphql/latest/mutations/articleUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const updatePayloadValidator = (updatePayload) => valueProvided(updatePayload)
  && typeof updatePayload === 'object';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['articleId'],
  ['updatePayload', updatePayloadValidator],
]);

const defaultReturnArticleAttrs = 'id title handle';

const shopifyArticleUpdate = async (
  credsPayload,
  articleId,
  updatePayload,
  {
    apiVersion,
    returnArticleAttrs = defaultReturnArticleAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    articleId,
    updatePayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'articleUpdate',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/Article/${ articleId }`,
        },
        article: {
          type: 'ArticleUpdateInput!',
          value: updatePayload,
        },
      },
      returnSchema: `article { ${ returnArticleAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyArticleUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyArticleUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "articleId": "959752435",
    "updatePayload": {
      "title": "Updated article title"
    }
  }'
*/