// https://developers.google.com/workspace/admin/directory/reference/rest/v1/users/get

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectory, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['userKey'],
]);

// userKey: primary email, alias email, or unique user id
const googleworkspaceUserGet = async (
  credsPayload,
  subject,
  userKey,
  {
    projection,
    viewType,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    userKey,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleAdminDirectory(credsPayload, { subject });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.users.get({
    userKey,
    ...projection && { projection },
    ...viewType && { viewType },
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceUserGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceUserGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "userKey": "jessie@teamrocket.jp"
  }'
*/
