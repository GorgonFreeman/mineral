// https://app.swaggerhub.com/apis-docs/Bleckmann/warehousing/1.6.2#/EVENT/getEvents

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { bleckmannGet, bleckmannGetter } = require('../bleckmann/bleckmannGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const bleckmannEventsGet = async (
  returnGetter,

  credsPayload,
  {
    // Both required by the API; ISO 8601 date-times without fractional seconds. createdTo is exclusive.
    createdFrom,
    createdTo,
    ...getterOptions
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
    '/warehousing/events',
    {
      params: {
        ...(createdFrom && { createdFrom }),
        ...(createdTo && { createdTo }),
      },
      ...getterOptions,
    },
  ];

  return returnGetter
    ? bleckmannGetter(...getterArgs)
    : bleckmannGet(...getterArgs);
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  bleckmannEventsGet: (...args) => bleckmannEventsGet(false, ...args),
  bleckmannEventsGetter: (...args) => bleckmannEventsGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/bleckmannEventsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "options": {
      "createdFrom": "2026-12-14T00:00:00Z",
      "createdTo": "2026-12-15T00:00:00Z"
    }
  }'
*/
