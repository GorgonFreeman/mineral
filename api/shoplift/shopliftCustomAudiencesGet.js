// https://docs.shoplift.ai/api-reference/public-api/list-custom-audiences

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftGet, shopliftGetter } = require('../shoplift/shopliftGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopliftCustomAudiencesGet = async (
  returnGetter,

  credsPayload,
  {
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

  const getterArgs = [
    credsPayload,
    '/custom-audiences',
    'customAudiences',
    {
      params: {},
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
  shopliftCustomAudiencesGet: shopliftCustomAudiencesGet.bind(null, false),
  shopliftCustomAudiencesGetter: shopliftCustomAudiencesGet.bind(null, true),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCustomAudiencesGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "options": {
      "limit": 25
    }
  }'
*/
