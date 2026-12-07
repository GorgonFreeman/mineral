// https://dev.tapcart.com/reference/put_client-appid-components-componentkey-versions

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['componentKey'],
  ['versionIndex'],
]);

const tapcartComponentVersionIndexUpdate = async (
  credsPayload,
  componentKey,
  versionIndex,
  {
    appId,
    owner,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    componentKey,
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
      url: `/client/${ appId }/components/${ componentKey }/versions`,
      body: {
        versionIndex,
        ...valueProvided(owner) && { owner },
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
  tapcartComponentVersionIndexUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartComponentVersionIndexUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "componentKey": "ProductCard",
    "versionIndex": 0
  }'
*/
