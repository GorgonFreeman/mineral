// https://docs.shoplift.ai/api-reference/public-api/pause-personalization

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['personalizationId'],
]);

const shopliftPersonalizationPauseSingle = async (
  credsPayload,
  personalizationId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: `/personalizations/${ personalizationId }/pause`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftPersonalizationPause = async (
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
    shopliftPersonalizationPauseSingle,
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
  shopliftPersonalizationPause,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftPersonalizationPause" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "personalizationId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/
