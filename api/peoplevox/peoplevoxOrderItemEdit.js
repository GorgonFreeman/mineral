// https://peoplevox.help.descartesservices.com/integration-templates$sales-order-items

const { json2csv } = require('json-2-csv');
const { credsValidator } = require('../validators');
const {
  ensureArray,
  everyIfArray,
  ArgsWarden,
  arrayToChunks,
  groupObjectsByFields,
  actionSingleOrMultiple,
} = require('../utils');
const { peoplevoxClient } = require('../peoplevox/peoplevox.utils');
const { MAX_REQUEST_ITEMS } = require('../peoplevox/peoplevox.constants');

const orderItemPayloadValidator = (itemPayload) => (
  itemPayload?.SalesOrderNumber && itemPayload?.ItemCode
);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['itemPayload', (i) => everyIfArray(orderItemPayloadValidator, i)],
]);

const peoplevoxOrderItemEditChunk = async (
  credsPayload,
  itemPayloads,
  {
    fetchClient = peoplevoxClient,
    action,
  } = {},
) => {

  const csvData = await json2csv(itemPayloads);

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      body: {
        saveRequest: {
          TemplateName: 'Sales order items',
          CsvData: csvData,
          ...(action != null ? { Action: action } : {}),
        },
      },
    },
    context: {
      credsPayload,
      action: 'SaveData',
    },
  });
};

const peoplevoxOrderItemEdit = async (
  credsPayload,
  itemPayload,
  {
    fetchClient = peoplevoxClient,
    action,
    // Keep each order's items in the same request, so a failed request can't
    // leave an order with only some of its items
    chunkBy = 'SalesOrderNumber',
    queueRunOptions,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    itemPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const itemPayloads = ensureArray(itemPayload);

  const buckets = groupObjectsByFields(itemPayloads);
  const chunksByBucket = buckets.map((bucket) => arrayToChunks(
    bucket,
    MAX_REQUEST_ITEMS,
    { ...chunkBy ? { chunkBy } : {} },
  ));
  const chunks = chunksByBucket.flat();

  return actionSingleOrMultiple(
    chunks,
    peoplevoxOrderItemEditChunk,
    (chunk) => ({
      args: [credsPayload, chunk, { fetchClient, action }],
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
  peoplevoxOrderItemEdit,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/peoplevoxOrderItemEdit" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "itemPayload": {
      "SalesOrderNumber": "7696610951240",
      "ItemCode": "EXDAL1218-2-XS",
      "QuantityOrdered": 1,
      "SalePrice": "49.95"
    }
  }'
*/
