// https://app.swaggerhub.com/apis-docs/Bleckmann/warehousing/1.5.2#/INVENTORY/getInventoryForId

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

const bleckmannInventoryGetSingle = async (
  credsPayload,
  sku,
  {
    fetchClient = bleckmannClient,
  } = {},
) => {

  return fetchClient.fetch({
    requestPayload: {
      url: `/warehousing/inventory/${ encodeURIComponent(sku) }`,
    },
    context: {
      credsPayload,
      resultPath: 'data',
    },
  });
};

const bleckmannInventoryGet = async (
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
    bleckmannInventoryGetSingle,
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
  bleckmannInventoryGet,
  bleckmannInventoryGetSingle,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/bleckmannInventoryGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "sku": "EXD1224-3-3XS/XXS"
  }'
*/
