// https://developers.google.com/workspace/admin/directory/reference/rest/v1/members/insert

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectoryGroups, googleApiCall } = require('../google/google.utils');

const memberDataValidator = (memberData) => {
  return Boolean(memberData?.email || memberData?.id);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['groupKey'],
  ['memberData', memberDataValidator],
]);

// memberData.role: MEMBER (default), MANAGER or OWNER
const googleworkspaceGroupMemberAdd = async (
  credsPayload,
  subject,
  groupKey,
  memberData,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    groupKey,
    memberData,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleAdminDirectoryGroups(credsPayload, { subject });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.members.insert({
    groupKey,
    requestBody: {
      role: 'MEMBER',
      ...memberData,
    },
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceGroupMemberAdd,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceGroupMemberAdd" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "groupKey": "twerp-sightings@teamrocket.jp",
    "memberData": { "email": "jessie@teamrocket.jp", "role": "MEMBER" }
  }'
*/
