// https://shopify.dev/docs/api/admin-graphql/latest/objects/ShopPolicy

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyClient } = require('./shopify.utils');

const defaultAttrs = 'id title body type url updatedAt';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopifyShopPoliciesGet = async (
  credsPayload,
  {
    apiVersion,
    attrs = defaultAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyClient.fetch({
    requestPayload: {
      method: 'post',
      body: {
        query: `
          query ShopPolicies {
            shop {
              shopPolicies {
                ${ attrs }
              }
            }
          }
        `,
      },
    },
    context: {
      credsPayload,
      apiVersion,
      resultPath: 'data.shop.shopPolicies',
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyShopPoliciesGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyShopPoliciesGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" }
  }'
*/