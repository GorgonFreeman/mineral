// https://app.swaggerhub.com/apis-docs/Bleckmann/warehousing/1.5.2#/PICKTICKET/getPicktickets

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { bleckmannGet, bleckmannGetter } = require('../bleckmann/bleckmannGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const bleckmannPickticketsGet = async (
  returnGetter,

  credsPayload,
  {
    // Date-times are ISO 8601 without fractional seconds
    createdFrom,
    createdTo,
    shippedFrom,
    shippedTo,
    // status default is INPROGRESS in the API; use ANY unless provided
    status = 'ANY',
    reference,
    customerReference,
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
    '/warehousing/picktickets',
    {
      params: {
        ...(createdFrom && { createdFrom }),
        ...(createdTo && { createdTo }),
        ...(shippedFrom && { shippedFrom }),
        ...(shippedTo && { shippedTo }),
        ...(status && { status }),
        ...(reference && { reference }),
        ...(customerReference && { customerReference }),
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
  bleckmannPickticketsGet: (...args) => bleckmannPickticketsGet(false, ...args),
  bleckmannPickticketsGetter: (...args) => bleckmannPickticketsGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/bleckmannPickticketsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "options": { "perPage": 20, "limit": 20 }
  }'

curl -X POST "http://localhost:8000/bleckmannPickticketsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "options": {
      "createdFrom": "2026-12-14T00:00:00Z",
      "createdTo": "2026-12-15T00:00:00Z"
    }
  }'
*/
