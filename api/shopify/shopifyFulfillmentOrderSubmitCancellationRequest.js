// https://shopify.dev/docs/api/admin-graphql/latest/mutations/fulfillmentOrderSubmitCancellationRequest

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('../shopify/shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['fulfillmentOrderId'],
]);

const defaultAttrs = 'id status requestStatus';

const shopifyFulfillmentOrderSubmitCancellationRequestSingle = async (
  credsPayload,
  fulfillmentOrderId,
  {
    apiVersion,
    returnAttrs = defaultAttrs,
    message,
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'fulfillmentOrderSubmitCancellationRequest',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/FulfillmentOrder/${ fulfillmentOrderId }`,
        },
        ...message && {
          message: {
            type: 'String',
            value: message,
          },
        },
      },
      returnSchema: `fulfillmentOrder { ${ returnAttrs } }`,
      apiVersion,
    },
  );
};

const shopifyFulfillmentOrderSubmitCancellationRequest = async (
  credsPayload,
  fulfillmentOrderId,
  {
    queueRunOptions,
    apiVersion,
    returnAttrs = defaultAttrs,
    message,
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
    shopifyFulfillmentOrderSubmitCancellationRequestSingle,
    (fulfillmentOrderIdItem) => ({
      args: [credsPayload, fulfillmentOrderIdItem, {
        apiVersion,
        returnAttrs,
        message,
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
  shopifyFulfillmentOrderSubmitCancellationRequest,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyFulfillmentOrderSubmitCancellationRequest" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "fulfillmentOrderId": "14979087237493"
  }'
*/
