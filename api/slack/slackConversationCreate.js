// https://docs.slack.dev/reference/methods/conversations.create

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { slackClient } = require('../slack/slack.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['name'],
]);

const slackConversationCreate = async (
  credsPayload,
  name,
  {
    isPrivate = true,
    useTokenType = 'user',
    inspect = false,
    fetchClient = slackClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    name,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const normalizedName = String(name).replace(/^#/, '');

  const response = await fetchClient.fetch({
    requestPayload: {
      url: '/conversations.create',
      method: 'post',
      body: {
        name: normalizedName,
        is_private: isPrivate,
      },
    },
    context: {
      credsPayload,
      useTokenType,
    },
    inspect,
  });

  if (!response.ok) {
    return response;
  }

  const payload = response.data;
  if (!payload?.ok) {
    return {
      ok: false,
      error: {
        code: 'SLACK_API_ERROR',
        message: payload?.error || 'conversations.create failed',
      },
    };
  }

  const channel = payload.channel;

  return {
    ok: true,
    data: {
      id: channel.id,
      name: channel.name,
      isPrivate: Boolean(channel.is_private),
    },
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  slackConversationCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/slackConversationCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "slack" },
    "name": "project_baddest_global",
    "options": {
      "isPrivate": true,
      "useTokenType": "user"
    }
  }'
*/