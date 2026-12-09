// https://shopify.dev/docs/api/admin-graphql/latest/mutations/fulfillmentOrderSubmitFulfillmentRequest

const { credsValidator } = require('../validators');
const { actionSingleOrMultiple, ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('../shopify/shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['fulfillmentOrderId'],
]);

const defaultAttrs = 'id requestStatus';

const shopifyFulfillmentOrderSubmitFulfillmentRequestSingle = async (
  credsPayload,
  fulfillmentOrderId,
  {
    apiVersion,
    returnAttrs = defaultAttrs,
    fulfillmentOrderLineItems,
    message,
  } = {},
) => {

  return shopifyMutationDo(
    credsPayload,
    'fulfillmentOrderSubmitFulfillmentRequest',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/FulfillmentOrder/${ fulfillmentOrderId }`,
        },
        ...fulfillmentOrderLineItems && {
          fulfillmentOrderLineItems: {
            type: '[FulfillmentOrderLineItemInput!]',
            value: fulfillmentOrderLineItems,
          },
        },
        ...message && {
          message: {
            type: 'String',
            value: message,
          },
        },
      },
      returnSchema: `submittedFulfillmentOrder { ${ returnAttrs } }`,
      apiVersion,
    },
  );
};

const shopifyFulfillmentOrderSubmitFulfillmentRequest = async (
  credsPayload,
  fulfillmentOrderId,
  {
    queueRunOptions,
    apiVersion,
    returnAttrs = defaultAttrs,
    fulfillmentOrderLineItems,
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
    shopifyFulfillmentOrderSubmitFulfillmentRequestSingle,
    (fulfillmentOrderIdItem) => ({
      args: [credsPayload, fulfillmentOrderIdItem, {
        apiVersion,
        returnAttrs,
        fulfillmentOrderLineItems,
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
  shopifyFulfillmentOrderSubmitFulfillmentRequest,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyFulfillmentOrderSubmitFulfillmentRequest" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "fulfillmentOrderId": "14979087237493"
  }'
*/
