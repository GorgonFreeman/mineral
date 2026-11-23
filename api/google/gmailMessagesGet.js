// https://developers.google.com/gmail/api/reference/rest/v1/users.messages/list

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGmail, googleApiCall } = require('../google/google.utils');
const { GOOGLE_SCOPES } = require('../google/google.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
]);

const gmailMessagesGet = async (
  credsPayload,
  subject,
  {
    q,
    maxResults = 25,
    pageToken,
    labelIds,
    includeSpamTrash = false,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGmail(credsPayload, {
    subject,
    scopes: GOOGLE_SCOPES.gmailReadonly,
  });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.users.messages.list({
    userId: 'me',
    maxResults,
    includeSpamTrash,
    ...q && { q },
    ...pageToken && { pageToken },
    ...labelIds && { labelIds },
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  gmailMessagesGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/gmailMessagesGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "john@whitefoxboutique.com",
    "options": {
      "q": "suburb Canada",
      "maxResults": 10
    }
  }'
*/
