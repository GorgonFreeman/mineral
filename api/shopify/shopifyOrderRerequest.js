// Cancels the current outstanding fulfillment with a 3rd party fulfillment
// provider, and recreates it. Ported from bedrock shopifyOrderReRequest.

const { credsValidator } = require('../validators');
const {
  ArgsWarden,
  actionSingleOrMultiple,
  everyIfArray,
  gidToId,
  objHasAny,
} = require('../utils');
const { shopifyOrderGet } = require('../shopify/shopifyOrderGet');
const { shopifyFulfillmentOrderSubmitCancellationRequest } = require('../shopify/shopifyFulfillmentOrderSubmitCancellationRequest');
const { shopifyFulfillmentOrderSubmitFulfillmentRequest } = require('../shopify/shopifyFulfillmentOrderSubmitFulfillmentRequest');
const { shopifyFulfillmentOrderCancel } = require('../shopify/shopifyFulfillmentOrderCancel');

const FULFILLMENT_ORDERS_FETCHED = 50;

const orderIdentifierValidator = (orderIdentifier) => {
  return objHasAny(orderIdentifier, ['orderId', 'orderName']);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['orderIdentifier', (i) => everyIfArray(orderIdentifierValidator, i)],
]);

const orderAttrs = `
  id
  name
  displayFulfillmentStatus
  fulfillmentOrders(first: ${ FULFILLMENT_ORDERS_FETCHED }) {
    edges {
      node {
        id
        requestStatus
        status
        assignedLocation {
          location {
            isFulfillmentService
            fulfillmentService {
              handle
              type
            }
          }
        }
        supportedActions {
          action
          externalUrl
        }
      }
    }
  }
`;

// Note: "fulfillable" is not useful here — it's false while remaining line
// items are IN_PROGRESS.

const shopifyOrderRerequestSingle = async (
  credsPayload,
  orderIdentifier,
  {
    apiVersion,
    forceCancellation = false,
    cancelMessage,
    fulfillMessage,
  } = {},
) => {

  const orderResponse = await shopifyOrderGet(
    credsPayload,
    orderIdentifier,
    {
      apiVersion,
      attrs: orderAttrs,
    },
  );

  if (!orderResponse?.ok) {
    return orderResponse;
  }

  const order = orderResponse.data;
  if (!order?.id) {
    return {
      ok: false,
      error: {
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      },
      data: orderResponse,
    };
  }

  const {
    id: orderGid,
    name: orderName,
    displayFulfillmentStatus,
    fulfillmentOrders = [],
  } = order;
  const orderId = gidToId(orderGid);

  if (displayFulfillmentStatus === 'FULFILLED') {
    return {
      ok: true,
      meta: {
        skipped: true,
        reason: 'already_fulfilled',
        orderId,
        orderName,
      },
    };
  }

  if (fulfillmentOrders.length >= FULFILLMENT_ORDERS_FETCHED) {
    return {
      ok: false,
      error: {
        code: 'FULFILLMENT_ORDERS_PAGE_LIMIT',
        message: `Order ${ orderName || orderId } could have more than one page of fulfillment orders. Please check manually.`,
      },
      data: order,
    };
  }

  const proceedStatuses = [
    'IN_PROGRESS',
    'UNFULFILLED',
    'REQUEST_DECLINED',
  ];
  if (!proceedStatuses.includes(displayFulfillmentStatus)) {
    return {
      ok: false,
      error: {
        code: 'UNSUPPORTED_FULFILLMENT_STATUS',
        message: `Unrecognised order fulfillment status ${ displayFulfillmentStatus } for ${ orderName || orderId }.`,
      },
      data: order,
    };
  }

  const fulfillmentServiceFulfillmentOrders = fulfillmentOrders.filter(
    (fo) => fo.assignedLocation?.location?.isFulfillmentService,
  );

  if (!fulfillmentServiceFulfillmentOrders.length) {
    return {
      ok: false,
      error: {
        code: 'NO_FULFILLMENT_SERVICE_ORDERS',
        message: `Expected fulfillment service fulfillment orders on ${ orderName || orderId }, but got none.`,
      },
      data: order,
    };
  }

  const responses = [];

  for (const fo of fulfillmentServiceFulfillmentOrders) {
    const {
      id: fulfillmentOrderGid,
      requestStatus,
    } = fo;
    const fulfillmentOrderId = gidToId(fulfillmentOrderGid);
    const supportedActions = (fo.supportedActions || []).map((sa) => sa.action);

    if (!supportedActions.length) {
      continue;
    }

    const response = {
      fulfillmentOrderId,
      requestStatus,
      supportedActions,
    };

    let idToRequestCancellation;
    let idToCancel;
    let idToRequestFulfillment;

    if (supportedActions.includes('REQUEST_CANCELLATION')) {
      idToRequestCancellation = fulfillmentOrderId;
      if (forceCancellation) {
        idToCancel = fulfillmentOrderId;
      }
    } else if (supportedActions.includes('CANCEL_FULFILLMENT_ORDER')) {
      // only SUBMITTED and CANCELLATION_REQUESTED
      if (requestStatus === 'CANCELLATION_REQUESTED' && !forceCancellation) {
        response.waitingForCancellationAcceptance = true;
        responses.push(response);
        continue;
      }

      idToCancel = fulfillmentOrderId;
    } else if (supportedActions.includes('REQUEST_FULFILLMENT')) {
      idToRequestFulfillment = fulfillmentOrderId;
    }

    if (!(idToRequestCancellation || idToCancel || idToRequestFulfillment)) {
      continue;
    }

    if (idToRequestCancellation) {
      const requestCancellationResponse = await shopifyFulfillmentOrderSubmitCancellationRequest(
        credsPayload,
        fulfillmentOrderId,
        {
          apiVersion,
          ...cancelMessage && { message: cancelMessage },
        },
      );

      if (!requestCancellationResponse?.ok) {
        return requestCancellationResponse;
      }

      response.requestCancellationResponse = requestCancellationResponse;
    }

    if (idToCancel) {
      const fulfillmentOrderCancelResponse = await shopifyFulfillmentOrderCancel(
        credsPayload,
        fulfillmentOrderId,
        {
          apiVersion,
        },
      );

      if (!fulfillmentOrderCancelResponse?.ok) {
        return fulfillmentOrderCancelResponse;
      }

      response.fulfillmentOrderCancelResponse = fulfillmentOrderCancelResponse;

      const replacementFulfillmentOrder = fulfillmentOrderCancelResponse.data?.replacementFulfillmentOrder;
      const replacementFulfillmentOrderGid = replacementFulfillmentOrder?.id;

      if (!replacementFulfillmentOrderGid) {
        return {
          ok: false,
          error: {
            code: 'NO_REPLACEMENT_FULFILLMENT_ORDER',
            message: `Cancel of fulfillment order ${ fulfillmentOrderId } on ${ orderName || orderId } did not return a replacement.`,
          },
          data: {
            order,
            fulfillmentOrderCancelResponse,
          },
        };
      }

      idToRequestFulfillment = gidToId(replacementFulfillmentOrderGid);
    }

    if (idToRequestFulfillment) {
      const requestFulfillmentResponse = await shopifyFulfillmentOrderSubmitFulfillmentRequest(
        credsPayload,
        idToRequestFulfillment,
        {
          apiVersion,
          ...fulfillMessage && { message: fulfillMessage },
        },
      );

      if (!requestFulfillmentResponse?.ok) {
        return requestFulfillmentResponse;
      }

      response.requestFulfillmentResponse = requestFulfillmentResponse;
      response.requestedFulfillmentOrderId = idToRequestFulfillment;
    }

    responses.push(response);
  }

  return {
    ok: true,
    data: {
      orderId,
      orderName,
      displayFulfillmentStatus,
      responses,
    },
  };
};

const shopifyOrderRerequest = async (
  credsPayload,
  orderIdentifier,
  {
    queueRunOptions,
    apiVersion,
    forceCancellation = false,
    cancelMessage,
    fulfillMessage,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    orderIdentifier,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    orderIdentifier,
    shopifyOrderRerequestSingle,
    (orderIdentifierItem) => ({
      args: [credsPayload, orderIdentifierItem, {
        apiVersion,
        forceCancellation,
        cancelMessage,
        fulfillMessage,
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
  shopifyOrderRerequest,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyOrderRerequest" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "orderIdentifier": { "orderId": "13983987695989" },
    "options": { "forceCancellation": true }
  }'
*/
