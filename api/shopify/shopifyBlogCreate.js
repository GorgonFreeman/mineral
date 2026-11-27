// https://shopify.dev/docs/api/admin-graphql/latest/mutations/blogCreate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const blogInputValidator = (blogInput) => valueProvided(blogInput?.title);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['blogInput', blogInputValidator],
]);

const defaultReturnBlogAttrs = 'id title handle';

const shopifyBlogCreate = async (
  credsPayload,
  blogInput,
  {
    apiVersion,
    returnBlogAttrs = defaultReturnBlogAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blogInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'blogCreate',
    {
      mutationVariables: {
        blog: {
          type: 'BlogCreateInput!',
          value: blogInput,
        },
      },
      returnSchema: `blog { ${ returnBlogAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyBlogCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyBlogCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "blogInput": {
      "title": "API test blog",
      "handle": "api-test-blog"
    }
  }'
*/