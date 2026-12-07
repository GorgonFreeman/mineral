// https://dev.tapcart.com/reference/get_client-appid-blocktemplates-blocktemplateid

const { ArgsWarden, actionSingleOrMultiple, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['blockTemplateId'],
]);

const tapcartBlockTemplateGetSingle = async (
  credsPayload,
  blockTemplateId,
  {
    appId,
    versionIndex,
    fetchClient = tapcartClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/client/${ appId }/blockTemplates/${ blockTemplateId }`,
      params: {
        ...valueProvided(versionIndex) && { versionIndex },
      },
    },
    context: {
      credsPayload,
      appId,
      resultPath: 'blockTemplate',
    },
  });
};

const tapcartBlockTemplateGet = async (
  credsPayload,
  blockTemplateId,
  {
    appId,
    versionIndex,
    queueRunOptions,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blockTemplateId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const appIdResponse = await resolveAppIdFromCreds({ appId, credsPayload });
  if (!appIdResponse.ok) {
    return appIdResponse;
  }
  ({ data: appId } = appIdResponse);

  return actionSingleOrMultiple(
    blockTemplateId,
    tapcartBlockTemplateGetSingle,
    (blockTemplateIdItem) => ({
      args: [credsPayload, blockTemplateIdItem, { appId, versionIndex, fetchClient }],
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
  tapcartBlockTemplateGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartBlockTemplateGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "blockTemplateId": "bt_123"
  }'
*/
