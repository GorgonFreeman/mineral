// https://docs.shoplift.ai/api-reference/public-api/launch-personalization

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['personalizationId'],
]);

const shopliftPersonalizationLaunchSingle = async (
  credsPayload,
  personalizationId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: `/personalizations/${ personalizationId }/launch`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftPersonalizationLaunch = async (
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
    shopliftPersonalizationLaunchSingle,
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
  shopliftPersonalizationLaunch,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftPersonalizationLaunch" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "personalizationId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/
