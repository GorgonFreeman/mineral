// https://www.gotolstoy.com/openapi.json — products-service/getProduct

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { tolstoyClient } = require('../tolstoy/tolstoy.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['appUrl'],
  ['productId'],
]);

const tolstoyProductGet = async (
  credsPayload,
  appUrl,
  productId,
  {
    skipVariantMetafields,
    fetchClient = tolstoyClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    appUrl,
    productId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/products-service/getProduct',
      body: {
        appUrl,
        productId: String(productId),
        ...(skipVariantMetafields !== undefined && { skipVariantMetafields }),
      },
    },
    context: {
      credsPayload,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tolstoyProductGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tolstoyProductGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tolstoy" },
    "appUrl": "white-fox-boutique-aus.myshopify.com",
    "productId": "1234567890"
  }'
*/