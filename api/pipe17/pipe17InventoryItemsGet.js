// https://apidoc.pipe17.com/#/operations/listInventory

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { pipe17Get, pipe17Getter } = require('../pipe17/pipe17Get');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const pipe17InventoryItemsGet = async (
  returnGetter, // Always bound

  credsPayload,
  {
    ...getterOptions // e.g. params, count, limit
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const getterArgs = [
    credsPayload,
    '/inventory',
    'inventory',
    {
      ...getterOptions,
    },
  ];

  return returnGetter
    ? pipe17Getter(...getterArgs)
    : pipe17Get(...getterArgs);
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  pipe17InventoryItemsGet: (...args) => pipe17InventoryItemsGet(false, ...args),
  pipe17InventoryItemsGetter: (...args) => pipe17InventoryItemsGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/pipe17InventoryItemsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "pipe17" },
    "options": {
      "count": 5,
      "limit": 10,
      "params": { "locationId": "123xyz" }
    }
  }'
*/
