// https://shopify.dev/docs/api/admin-graphql/latest/mutations/blogDelete

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  // TODO: accept blogIdentifier with expanded lookup options.
  ['blogId'],
]);

const shopifyBlogDeleteSingle = async (
  credsPayload,
  blogId,
  {
    apiVersion,
    returnSchema = 'deletedBlogId',
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'blogDelete',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/Blog/${ blogId }`,
        },
      },
      returnSchema,
      apiVersion,
    },
  );
};

const shopifyBlogDelete = async (
  credsPayload,
  blogId,
  {
    queueRunOptions,
    apiVersion,
    returnSchema = 'deletedBlogId',
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blogId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    blogId,
    shopifyBlogDeleteSingle,
    (blogIdItem) => ({
      args: [credsPayload, blogIdItem, { apiVersion, returnSchema }],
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
  shopifyBlogDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyBlogDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "blogId": "389767568"
  }'
*/