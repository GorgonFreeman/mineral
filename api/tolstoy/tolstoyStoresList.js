// https://www.gotolstoy.com/openapi.json — account-service/listStores

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { tolstoyClient } = require('../tolstoy/tolstoy.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const tolstoyStoresList = async (
  credsPayload,
  {
    fetchClient = tolstoyClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/account-service/listStores',
      body: {},
    },
    context: {
      credsPayload,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tolstoyStoresList,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tolstoyStoresList" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tolstoy" }
  }'
*/