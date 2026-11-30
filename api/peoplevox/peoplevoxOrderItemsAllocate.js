// https://peoplevox.help.descartesservices.com/en/integrations/peoplevox-api-guide/api-data-types~7394583284628398000
// SaveData Action 0 on an existing Sales order items row allocates that line.

const { credsValidator } = require('../validators');
const {
  ArgsWarden,
  ensureArray,
  actionSingleOrMultiple,
} = require('../utils');
const { peoplevoxGetSingle } = require('../peoplevox/peoplevoxGetSingle');
const { peoplevoxOrderItemEdit } = require('../peoplevox/peoplevoxOrderItemEdit');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['salesOrderNumber'],
]);

const peoplevoxOrderItemsAllocateSingle = async (
  credsPayload,
  salesOrderNumber,
  options = {},
) => {

  const itemsResponse = await peoplevoxGetSingle(
    credsPayload,
    'Sales order items',
    {
      searchClause: `SalesOrderNumber.Equals("${ salesOrderNumber }")`,
    },
    options,
  );

  if (!itemsResponse.ok) {
    return itemsResponse;
  }

  const itemPayloads = ensureArray(itemsResponse.data)
    .filter((item = {}) => {
      const {
        ItemCode,
        QuantityOrdered = 0,
        QuantityAllocated = 0,
      } = item;
      return ItemCode && Number(QuantityOrdered) > Number(QuantityAllocated);
    })
    .map(item => ({
      SalesOrderNumber: item.SalesOrderNumber,
      ItemCode: item.ItemCode,
      Line: item.Line,
      QuantityOrdered: item.QuantityOrdered,
    }));

  if (!itemPayloads.length) {
    if (ensureArray(itemsResponse.data).some(item => item?.ItemCode)) {
      return {
        ok: true,
        data: { skipped: 'all lines fully allocated' },
      };
    }

    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: `No sales order items found for ${ salesOrderNumber }`,
      },
    };
  }

  return peoplevoxOrderItemEdit(
    credsPayload,
    itemPayloads,
    {
      ...options,
      action: 0,
    },
  );
};

const peoplevoxOrderItemsAllocate = async (
  credsPayload,
  salesOrderNumber,
  {
    queueRunOptions,
    ...options
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    salesOrderNumber,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    salesOrderNumber,
    peoplevoxOrderItemsAllocateSingle,
    (salesOrderNumberItem) => ({
      args: [credsPayload, salesOrderNumberItem, options],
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
  peoplevoxOrderItemsAllocate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/peoplevoxOrderItemsAllocate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "salesOrderNumber": "7680864157768"
  }'
*/
