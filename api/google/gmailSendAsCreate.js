// https://developers.google.com/gmail/api/reference/rest/v1/users.settings.sendAs/create
// Adding an address other than the user's own requires domain-wide delegation.
// If Gmail needs verification, it emails the address and verificationStatus is "pending".

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { GOOGLE_SCOPES } = require('../google/google.constants');
const { getGmail, googleApiCall } = require('../google/google.utils');

const sendAsValidator = (sendAs) => {
  return Boolean(sendAs?.sendAsEmail);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['sendAs', sendAsValidator],
]);

const gmailSendAsCreate = async (
  credsPayload,
  subject,
  sendAs,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    sendAs,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGmail(credsPayload, {
    subject,
    scopes: GOOGLE_SCOPES.gmailSettingsSharing,
  });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.users.settings.sendAs.create({
    userId: 'me',
    requestBody: sendAs,
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  gmailSendAsCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/gmailSendAsCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "jessie@teamrocket.jp",
    "sendAs": {
      "sendAsEmail": "twerp-sightings@teamrocket.jp",
      "displayName": "Team Rocket",
      "treatAsAlias": false
    }
  }'
*/
