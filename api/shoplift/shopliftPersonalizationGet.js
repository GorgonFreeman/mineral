// https://docs.shoplift.ai/api-reference/public-api/get-personalization

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['personalizationId'],
]);

const shopliftPersonalizationGetSingle = async (
  credsPayload,
  personalizationId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/personalizations/${ personalizationId }`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftPersonalizationGet = async (
  credsPayload,
  personalizationId,
  {
    queueRunOptions,
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    personalizationId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    personalizationId,
    shopliftPersonalizationGetSingle,
    (personalizationIdItem) => ({
      args: [credsPayload, personalizationIdItem, { fetchClient }],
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
  shopliftPersonalizationGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftPersonalizationGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "personalizationId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/
