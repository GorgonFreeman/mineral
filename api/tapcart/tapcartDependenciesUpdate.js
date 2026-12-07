// https://dev.tapcart.com/reference/post_client-appid-dependencies

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['dependencies', Array.isArray],
]);

const tapcartDependenciesUpdate = async (
  credsPayload,
  dependencies,
  {
    appId,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    dependencies,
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
      method: 'post',
      url: `/client/${ appId }/dependencies`,
      body: {
        dependencies,
      },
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
  tapcartDependenciesUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartDependenciesUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "dependencies": ["react@18.2.0"]
  }'
*/
