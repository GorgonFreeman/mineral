// https://docs.shoplift.ai/api-reference/public-api/list-personalizations

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftGet, shopliftGetter } = require('../shoplift/shopliftGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopliftPersonalizationsGet = async (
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
    '/personalizations',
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
  shopliftPersonalizationsGet: shopliftPersonalizationsGet.bind(null, false),
  shopliftPersonalizationsGetter: shopliftPersonalizationsGet.bind(null, true),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftPersonalizationsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "options": {
      "status": "active",
      "limit": 5
    }
  }'
*/
