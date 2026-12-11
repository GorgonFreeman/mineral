// https://developers.google.com/workspace/admin/directory/reference/rest/v1/groups/get

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectoryGroups, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['groupKey'],
]);

// groupKey: group email, alias or unique id
const googleworkspaceGroupGet = async (
  credsPayload,
  subject,
  groupKey,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    groupKey,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleAdminDirectoryGroups(credsPayload, { subject });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.groups.get({
    groupKey,
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceGroupGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceGroupGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "groupKey": "twerp-sightings@teamrocket.jp"
  }'
*/
