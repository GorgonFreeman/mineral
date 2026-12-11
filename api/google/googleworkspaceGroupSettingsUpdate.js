// https://developers.google.com/workspace/admin/groups-settings/v1/reference/groups/patch

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleGroupsSettings, googleApiCall } = require('../google/google.utils');

const groupSettingsValidator = (groupSettings) => {
  return Boolean(groupSettings && typeof groupSettings === 'object' && Object.keys(groupSettings).length);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['groupEmail'],
  ['groupSettings', groupSettingsValidator],
]);

// Patch semantics. The API takes booleans as strings, e.g. "enableCollaborativeInbox": "true".
const googleworkspaceGroupSettingsUpdate = async (
  credsPayload,
  subject,
  groupEmail,
  groupSettings,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    groupEmail,
    groupSettings,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleGroupsSettings(credsPayload, { subject });

  if (error) {
    return error;
  }

  const requestBody = Object.fromEntries(
    Object.entries(groupSettings).map(([key, value]) => [
      key,
      typeof value === 'boolean' ? String(value) : value,
    ]),
  );

  return googleApiCall(() => client.groups.patch({
    groupUniqueId: groupEmail,
    alt: 'json',
    requestBody,
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceGroupSettingsUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceGroupSettingsUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "groupEmail": "twerp-sightings@teamrocket.jp",
    "groupSettings": {
      "enableCollaborativeInbox": true,
      "whoCanPostMessage": "ANYONE_CAN_POST",
      "whoCanAssistContent": "ALL_MEMBERS"
    }
  }'
*/
