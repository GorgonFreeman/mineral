// https://developers.google.com/workspace/admin/directory/reference/rest/v1/groups/insert

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectoryGroups, googleApiCall } = require('../google/google.utils');

const groupDataValidator = (groupData) => {
  return Boolean(groupData?.email);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['groupData', groupDataValidator],
]);

const googleworkspaceGroupCreate = async (
  credsPayload,
  subject,
  groupData,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    groupData,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleAdminDirectoryGroups(credsPayload, { subject });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.groups.insert({
    requestBody: groupData,
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceGroupCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceGroupCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "groupData": {
      "email": "twerp-sightings@teamrocket.jp",
      "name": "Twerp Sightings",
      "description": "Reports of Pikachu sightings across Kanto"
    }
  }'
*/
