// https://docs.slack.dev/reference/methods/conversations.members
// https://docs.slack.dev/reference/methods/users.info

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { slackClient } = require('../slack/slack.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['channelId'],
]);

const digestUser = (user) => {
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    realName: user.real_name,
    email: user.profile?.email,
    deleted: Boolean(user.deleted),
    isBot: Boolean(user.is_bot),
  };
};

const slackConversationMembersGet = async (
  credsPayload,
  channelId,
  {
    limit = 200,
    includeDeleted = false,
    includeBots = false,
    useTokenType = 'bot',
    inspect = false,
    fetchClient = slackClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    channelId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const memberIds = [];
  let cursor;

  for (;;) {
    const response = await fetchClient.fetch({
      requestPayload: {
        url: '/conversations.members',
        method: 'get',
        params: {
          channel: channelId,
          limit,
          ...(cursor ? { cursor } : {}),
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
          message: payload?.error || 'conversations.members failed',
          details: payload,
        },
      };
    }

    memberIds.push(...(payload.members || []));
    cursor = payload.response_metadata?.next_cursor;
    if (!cursor) {
      break;
    }
  }

  const users = [];
  for (const userId of memberIds) {
    const response = await fetchClient.fetch({
      requestPayload: {
        url: '/users.info',
        method: 'get',
        params: { user: userId },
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
          message: payload?.error || 'users.info failed',
          details: payload,
        },
      };
    }

    const user = payload.user;
    if (!includeDeleted && user?.deleted) {
      continue;
    }
    if (!includeBots && (user?.is_bot || user?.id === 'USLACKBOT')) {
      continue;
    }
    const digested = digestUser(user);
    if (digested) {
      users.push(digested);
    }
  }

  users.sort((a, b) => (a.realName || a.name || '').localeCompare(b.realName || b.name || ''));

  return {
    ok: true,
    data: {
      channelId,
      count: users.length,
      members: users,
    },
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  slackConversationMembersGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/slackConversationMembersGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "slack" },
    "channelId": "C082ESVKAJJ"
  }'
*/