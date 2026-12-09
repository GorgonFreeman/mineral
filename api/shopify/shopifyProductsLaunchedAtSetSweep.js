/*
 * Populates a custom.launched_at metafield. 
 * To be launched, products must be published, with inventory.
 * This can be used in place of published_at for a more accurate new > old sort order.
*/

const { credsValidator } = require('../validators');
const {
  ArgsWarden,
  actionSingleOrMultiple,
  everyIfArray,
} = require('../utils');
const { shopifyProductsGet } = require('./shopifyProductsGet');
const { shopifyMetafieldsSet } = require('./shopifyMetafieldsSet');

const argsWarden = new ArgsWarden([
  ['credsPayload', (i) => everyIfArray(credsValidator, i)],
]);

const shopifyProductsLaunchedAtSetSweepSingle = async (
  credsPayload,
  {
    apiVersion,
    ...getterOptions
  } = {},
) => {

  const productsResponse = await shopifyProductsGet(
    credsPayload,
    {
      apiVersion,
      queries: ['published_at:*'],
      attrs: `
        id
        publishedAt
        metafield(namespace: "custom", key: "launched_at") {
          value
        }
        variants(first: 100) {
          edges {
            node {
              inventoryQuantity
            }
          }
        }
      `,
      ...getterOptions,
    },
  );

  if (!productsResponse?.ok) {
    return productsResponse;
  }

  const metafields = (productsResponse.data || [])
    .filter((product) => (
      !product.metafield?.value
      && product.publishedAt
      && (product.variants || []).some((variant) => (variant.inventoryQuantity || 0) > 0)
    ))
    .map((product) => ({
      ownerId: product.id,
      namespace: 'custom',
      key: 'launched_at',
      type: 'date',
      value: product.publishedAt.split('T')[0],
    }));

  if (!metafields.length) {
    return {
      ok: true,
      data: {
        updated: 0,
      },
    };
  }

  const setResponse = await shopifyMetafieldsSet(
    credsPayload,
    metafields,
    {
      apiVersion,
    },
  );

  if (!setResponse?.ok) {
    return setResponse;
  }

  return {
    ok: true,
    data: {
      updated: metafields.length,
    },
  };
};

const shopifyProductsLaunchedAtSetSweep = async (
  credsPayload,
  {
    queueRunOptions,
    ...options
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    credsPayload,
    shopifyProductsLaunchedAtSetSweepSingle,
    (credsPayloadItem) => ({
      args: [credsPayloadItem, options],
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
  shopifyProductsLaunchedAtSetSweep,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyProductsLaunchedAtSetSweep" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" }
  }'
*/
