// https://peoplevox.help.descartesservices.com/en/integrations/peoplevox-api-guide/api-data-types~7394583284628398000
// SaveData Action 2 deletes the rows sent. Peoplevox blocks deleting records that have purchase order history.

const { json2csv } = require('json-2-csv');
const { credsValidator } = require('../validators');
const {
  ensureArray,
  everyIfArray,
  ArgsWarden,
  arrayToChunks,
  actionSingleOrMultiple,
} = require('../utils');
const { peoplevoxClient } = require('../peoplevox/peoplevox.utils');
const { MAX_REQUEST_ITEMS } = require('../peoplevox/peoplevox.constants');

const DELETE_ACTION = 2;

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['salesOrderNumber', (n) => everyIfArray((v) => typeof v === 'string' && v.length > 0, n)],
]);

const peoplevoxOrderDeleteChunk = async (
  credsPayload,
  salesOrderNumbers,
  {
    fetchClient = peoplevoxClient,
  } = {},
) => {

  const csvData = await json2csv(salesOrderNumbers.map((SalesOrderNumber) => ({ SalesOrderNumber })));

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      body: {
        saveRequest: {
          TemplateName: 'Sales orders',
          CsvData: csvData,
          Action: DELETE_ACTION,
        },
      },
    },
    context: {
      credsPayload,
      action: 'SaveData',
    },
  });
};

const peoplevoxOrderDelete = async (
  credsPayload,
  salesOrderNumber,
  {
    fetchClient = peoplevoxClient,
    queueRunOptions,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    salesOrderNumber,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const chunks = arrayToChunks(ensureArray(salesOrderNumber), MAX_REQUEST_ITEMS);

  return actionSingleOrMultiple(
    chunks,
    peoplevoxOrderDeleteChunk,
    (chunk) => ({
      args: [credsPayload, chunk, { fetchClient }],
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
  peoplevoxOrderDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/peoplevoxOrderDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "salesOrderNumber": "1234567890"
  }'
*/
