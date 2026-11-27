// https://shopify.dev/docs/api/admin-graphql/latest/mutations/pageCreate

const { credsValidator } = require('../validators');
const { ArgsWarden, valueProvided } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const pageInputValidator = (pageInput) => valueProvided(pageInput?.title);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['pageInput', pageInputValidator],
]);

const defaultReturnPageAttrs = 'id title handle templateSuffix';

const shopifyPageCreate = async (
  credsPayload,
  pageInput,
  {
    apiVersion,
    returnPageAttrs = defaultReturnPageAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    pageInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'pageCreate',
    {
      mutationVariables: {
        page: {
          type: 'PageCreateInput!',
          value: pageInput,
        },
      },
      returnSchema: `page { ${ returnPageAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyPageCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyPageCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "pageInput": {
      "title": "API test page",
      "handle": "api-test-page",
      "isPublished": false
    }
  }'
*/