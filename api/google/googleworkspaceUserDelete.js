// https://developers.google.com/workspace/admin/directory/reference/rest/v1/users/delete
// Deleted users can be restored from the Admin console for 20 days.

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectory, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['userKey'],
]);

const googleworkspaceUserDelete = async (
  credsPayload,
  subject,
  userKey,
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

  return googleApiCall(() => client.users.delete({
    userKey,
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceUserDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceUserDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "userKey": "meowth@teamrocket.jp"
  }'
*/
