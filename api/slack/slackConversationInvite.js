// https://docs.slack.dev/reference/methods/conversations.invite

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { slackClient } = require('../slack/slack.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['channelId'],
  ['userIds'],
]);

const slackConversationInvite = async (
  credsPayload,
  channelId,
  userIds,
  {
    useTokenType = 'user',
    inspect = false,
    fetchClient = slackClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    channelId,
    userIds,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const invited = [];
  const skipped = [];

  for (const userId of userIds) {
    const response = await fetchClient.fetch({
      requestPayload: {
        url: '/conversations.invite',
        method: 'post',
        body: {
          channel: channelId,
          users: userId,
        },
      },
      context: {
        credsPayload,
        useTokenType,
      },
      inspect,
    });

    const payload = response.data;
    if (response.ok && payload?.ok) {
      invited.push(userId);
      continue;
    }

    const slackError = payload?.error;
    if (slackError === 'already_in_channel') {
      skipped.push({ userId, reason: slackError });
      continue;
    }

    return {
      ok: false,
      error: {
        code: 'SLACK_API_ERROR',
        message: slackError || 'conversations.invite failed',
        userId,
      },
    };
  }

  return {
    ok: true,
    data: {
      invited,
      skipped,
    },
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  slackConversationInvite,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/slackConversationInvite" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "slack" },
    "channelId": "CXXXXXXXX",
    "userIds": ["UXXXXXXXX"],
    "options": {
      "useTokenType": "user"
    }
  }'
*/