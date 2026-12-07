// https://docs.shoplift.ai/api-reference/public-api/list-tests

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftGet, shopliftGetter } = require('../shoplift/shopliftGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopliftTestsGet = async (
  returnGetter,

  credsPayload,
  {
    status,
    perPage,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const params = {
    ...(valueProvided(status) && { status }),
  };

  const getterArgs = [
    credsPayload,
    '/tests',
    'data',
    {
      params,
      perPage,
      ...getterOptions,
    },
  ];

  return returnGetter
    ? shopliftGetter(...getterArgs)
    : shopliftGet(...getterArgs);
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftTestsGet: shopliftTestsGet.bind(null, false),
  shopliftTestsGetter: shopliftTestsGet.bind(null, true),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTestsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "options": {
      "status": "active",
      "limit": 5
    }
  }'
*/
