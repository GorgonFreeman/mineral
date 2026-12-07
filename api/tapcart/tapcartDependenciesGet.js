// https://dev.tapcart.com/reference/get_client-appid-dependencies

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const tapcartDependenciesGet = async (
  credsPayload,
  {
    appId,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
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
      method: 'get',
      url: `/client/${ appId }/dependencies`,
    },
    context: {
      credsPayload,
      appId,
      resultPath: 'dependencies',
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tapcartDependenciesGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartDependenciesGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" }
  }'
*/
