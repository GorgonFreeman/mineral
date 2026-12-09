// https://shopify.dev/docs/api/admin-graphql/latest/mutations/fulfillmentOrderCancel

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('../shopify/shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['fulfillmentOrderId'],
]);

const defaultReturnSchema = `
  fulfillmentOrder { id status requestStatus }
  replacementFulfillmentOrder { id status requestStatus }
`;

const shopifyFulfillmentOrderCancelSingle = async (
  credsPayload,
  fulfillmentOrderId,
  {
    apiVersion,
    returnSchema = defaultReturnSchema,
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'fulfillmentOrderCancel',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/FulfillmentOrder/${ fulfillmentOrderId }`,
        },
      },
      returnSchema,
      apiVersion,
    },
  );
};

const shopifyFulfillmentOrderCancel = async (
  credsPayload,
  fulfillmentOrderId,
  {
    queueRunOptions,
    apiVersion,
    returnSchema = defaultReturnSchema,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    fulfillmentOrderId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    fulfillmentOrderId,
    shopifyFulfillmentOrderCancelSingle,
    (fulfillmentOrderIdItem) => ({
      args: [credsPayload, fulfillmentOrderIdItem, {
        apiVersion,
        returnSchema,
      }],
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
  shopifyFulfillmentOrderCancel,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyFulfillmentOrderCancel" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "fulfillmentOrderId": "14979087237493"
  }'
*/
