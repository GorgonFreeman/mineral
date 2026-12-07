// https://dev.tapcart.com/reference/put_client-appid-blocktemplates-blocktemplateid-versions

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['blockTemplateId'],
  ['versionIndex'],
]);

const tapcartBlockTemplateVersionIndexUpdate = async (
  credsPayload,
  blockTemplateId,
  versionIndex,
  {
    appId,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blockTemplateId,
    versionIndex,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const appIdResponse = await resolveAppIdFromCreds({ appId, credsPayload });
  if (!appIdResponse.ok) {
    return appIdResponse;
  }
  ({ data: appId } = appIdResponse);

  return fetchClient.fetch({
    requestPayload: {
      method: 'put',
      url: `/client/${ appId }/blockTemplates/${ blockTemplateId }/versions`,
      body: {
        versionIndex,
      },
    },
    context: {
      credsPayload,
      appId,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tapcartBlockTemplateVersionIndexUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartBlockTemplateVersionIndexUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "blockTemplateId": "bt_123",
    "versionIndex": 0
  }'
*/
