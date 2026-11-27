// https://shopify.dev/docs/api/admin-graphql/latest/mutations/orderCreate

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('../shopify/shopifyMutationDo');

const orderCreateInputValidator = (orderCreateInput) => {
  const { lineItems } = orderCreateInput || {};
  return Array.isArray(lineItems) && lineItems.length > 0;
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['orderCreateInput', orderCreateInputValidator],
]);

const defaultReturnOrderAttrs = 'id name displayFinancialStatus displayFulfillmentStatus';

const shopifyOrderCreate = async (
  credsPayload,
  orderCreateInput,
  {
    apiVersion,
    orderCreateOptions,
    returnOrderAttrs = defaultReturnOrderAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    orderCreateInput,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'orderCreate',
    {
      mutationVariables: {
        order: {
          type: 'OrderCreateOrderInput!',
          value: orderCreateInput,
        },
        ...(orderCreateOptions && {
          options: {
            type: 'OrderCreateOptionsInput',
            value: orderCreateOptions,
          },
        }),
      },
      returnSchema: `order { ${ returnOrderAttrs } }`,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyOrderCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyOrderCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "orderCreateInput": {
      "lineItems": [
        {
          "variantId": "gid://shopify/ProductVariant/1234567890",
          "quantity": 1,
          "priceSet": {
            "shopMoney": {
              "amount": "50.00",
              "currencyCode": "AUD"
            }
          }
        }
      ],
      "customer": {
        "toAssociate": {
          "id": "gid://shopify/Customer/1234567890"
        }
      },
      "financialStatus": "PAID",
      "transactions": [
        {
          "kind": "SALE",
          "status": "SUCCESS",
          "gateway": "manual",
          "amountSet": {
            "shopMoney": {
              "amount": "50.00",
              "currencyCode": "AUD"
            }
          }
        }
      ]
    },
    "options": {
      "orderCreateOptions": {
        "inventoryBehaviour": "BYPASS",
        "sendReceipt": false,
        "sendFulfillmentReceipt": false
      }
    }
  }'
*/