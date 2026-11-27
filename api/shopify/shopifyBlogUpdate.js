// https://shopify.dev/docs/api/admin-graphql/latest/mutations/blogUpdate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const updatePayloadValidator = (updatePayload) => valueProvided(updatePayload)
  && typeof updatePayload === 'object';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  // TODO: accept blogIdentifier with expanded lookup options.
  ['blogId'],
  ['updatePayload', updatePayloadValidator],
]);

const defaultReturnBlogAttrs = 'id title handle';

const shopifyBlogUpdate = async (
  credsPayload,
  blogId,
  updatePayload,
  {
    apiVersion,
    returnBlogAttrs = defaultReturnBlogAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blogId,
    updatePayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'blogUpdate',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/Blog/${ blogId }`,
        },
        blog: {
          type: 'BlogUpdateInput!',
          value: updatePayload,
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
  shopifyBlogUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyBlogUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "blogId": "389767568",
    "updatePayload": {
      "title": "Updated blog title"
    }
  }'
*/