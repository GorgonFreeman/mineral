// https://app.swaggerhub.com/apis-docs/Bleckmann/warehousing/1.5.2#/SKU/getSkuForId

const { credsValidator } = require('../validators');
const {
  ArgsWarden,
  actionSingleOrMultiple,
  valueProvided,
} = require('../utils');
const { bleckmannClient } = require('../bleckmann/bleckmann.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['sku', valueProvided],
]);

const bleckmannSkuGetSingle = async (
  credsPayload,
  sku,
  {
    fetchClient = bleckmannClient,
  } = {},
) => {

  // Single-SKU responses are the object itself (not wrapped in `data`)
  return fetchClient.fetch({
    requestPayload: {
      url: `/warehousing/skus/${ encodeURIComponent(sku) }`,
    },
    context: {
      credsPayload,
    },
  });
};

const bleckmannSkuGet = async (
  credsPayload,
  sku,
  {
    queueRunOptions,
    ...options
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    sku,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    sku,
    bleckmannSkuGetSingle,
    (skuItem) => ({
      args: [credsPayload, skuItem, options],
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
  bleckmannSkuGet,
  bleckmannSkuGetSingle,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/bleckmannSkuGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "sku": "WFSK716-1-XL"
  }'
*/
