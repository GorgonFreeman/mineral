// https://developers.google.com/gmail/api/reference/rest/v1/users.settings.filters/create

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { GOOGLE_SCOPES } = require('../google/google.constants');
const { getGmail, googleApiCall } = require('../google/google.utils');

const filterValidator = (filter) => {
  return Boolean(filter?.criteria) && Boolean(filter?.action);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['filter', filterValidator],
  ['labelName'],
]);

const ensureLabelId = async (client, labelName) => {
  const listed = await client.users.labels.list({ userId: 'me' });
  const existing = (listed.data.labels || []).find(
    (label) => label.name === labelName,
  );
  if (existing) {
    return existing.id;
  }
  const created = await client.users.labels.create({
    userId: 'me',
    requestBody: {
      name: labelName,
      labelListVisibility: 'labelShow',
      messageListVisibility: 'show',
    },
  });
  return created.data.id;
};

const gmailFilterCreate = async (
  credsPayload,
  subject,
  filter,
  labelName,
) => {
  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    filter,
    labelName,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGmail(credsPayload, {
    subject,
    scopes: GOOGLE_SCOPES.gmailSettings,
  });

  if (error) {
    return error;
  }

  const requestBody = {
    criteria: { ...filter.criteria },
    action: { ...filter.action },
  };

  if (labelName) {
    // Resolve label id via readonly (DWD often lacks gmail.labels create scope).
    const readonly = await getGmail(credsPayload, {
      subject,
      scopes: GOOGLE_SCOPES.gmailReadonly,
    });
    if (readonly.error) {
      return readonly.error;
    }
    try {
      const labelId = await ensureLabelId(readonly.client, labelName);
      const addLabelIds = new Set(requestBody.action.addLabelIds || []);
      addLabelIds.add(labelId);
      requestBody.action.addLabelIds = [...addLabelIds];
    } catch (labelError) {
      return {
        ok: false,
        error: {
          code: 'GMAIL_LABEL_ERROR',
          message: labelError.message,
          details: labelError.response?.data ?? labelError.errors ?? labelError,
        },
      };
    }
  }

  return googleApiCall(() => client.users.settings.filters.create({
    userId: 'me',
    requestBody,
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  gmailFilterCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/gmailFilterCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "johntheshopifydeveloper@gmail.com",
    "labelName": "whatevs",
    "filter": {
      "criteria": { "from": "haters@h8mail.com" },
      "action": { "removeLabelIds": ["INBOX"] }
    }
  }'
*/
