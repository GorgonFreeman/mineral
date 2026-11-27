// https://shopify.dev/docs/api/admin-graphql/latest/mutations/articleCreate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const articleInputValidator = (articleInput) => valueProvided(articleInput?.title);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  // TODO: accept blogIdentifier with expanded lookup options.
  ['blogId'],
  ['articleInput', articleInputValidator],
]);

const defaultReturnArticleAttrs = 'id title handle blog { id handle }';

const shopifyArticleCreate = async (
  credsPayload,
  blogId,
  articleInput,
  {
    apiVersion,
    returnArticleAttrs = defaultReturnArticleAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blogId,
    articleInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'articleCreate',
    {
      mutationVariables: {
        article: {
          type: 'ArticleCreateInput!',
          value: {
            ...articleInput,
            blogId: `gid://shopify/Blog/${ blogId }`,
          },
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
  shopifyArticleCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyArticleCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "blogId": "389767568",
    "articleInput": {
      "title": "API test article",
      "handle": "api-test-article",
      "body": "Article body.",
      "isPublished": false
    }
  }'
*/