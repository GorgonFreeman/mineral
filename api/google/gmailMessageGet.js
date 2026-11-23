// https://developers.google.com/gmail/api/reference/rest/v1/users.messages/get

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { getGmail, googleApiCall } = require('../google/google.utils');
const { GOOGLE_SCOPES } = require('../google/google.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['id'],
]);

const gmailMessageGetSingle = async (
  credsPayload,
  subject,
  id,
  {
    format = 'metadata',
    metadataHeaders = ['From', 'To', 'Subject', 'Date'],
  } = {},
) => {
  const { client, error } = await getGmail(credsPayload, {
    subject,
    scopes: GOOGLE_SCOPES.gmailReadonly,
  });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.users.messages.get({
    userId: 'me',
    id,
    format,
    ...format === 'metadata' && { metadataHeaders },
  }));
};

const gmailMessageGet = async (
  credsPayload,
  subject,
  id,
  {
    queueRunOptions,
    ...options
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    id,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    id,
    gmailMessageGetSingle,
    (idItem) => ({
      args: [credsPayload, subject, idItem, options],
    }),
    {
      ...(queueRunOptions ? { queueRunOptions } : {}),
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  gmailMessageGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/gmailMessageGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "john@whitefoxboutique.com",
    "id": "MESSAGE_ID",
    "options": { "format": "full" }
  }'
*/
