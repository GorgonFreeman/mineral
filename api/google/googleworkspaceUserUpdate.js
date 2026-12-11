// https://developers.google.com/workspace/admin/directory/reference/rest/v1/users/patch

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectory, googleApiCall } = require('../google/google.utils');

const userUpdateValidator = (userUpdate) => {
  return Boolean(userUpdate && typeof userUpdate === 'object' && Object.keys(userUpdate).length);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['userKey'],
  ['userUpdate', userUpdateValidator],
]);

// Patch semantics: only the fields in userUpdate change.
// e.g. { "suspended": true }, { "password": "...", "changePasswordAtNextLogin": true },
// { "primaryEmail": "new@domain.com" } (renames; old address becomes an alias)
const googleworkspaceUserUpdate = async (
  credsPayload,
  subject,
  userKey,
  userUpdate,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    userKey,
    userUpdate,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleAdminDirectory(credsPayload, { subject });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.users.patch({
    userKey,
    requestBody: userUpdate,
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceUserUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceUserUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "userKey": "james@teamrocket.jp",
    "userUpdate": { "suspended": true }
  }'
*/
