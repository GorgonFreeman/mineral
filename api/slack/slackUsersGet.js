// https://docs.slack.dev/reference/methods/users.list

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { slackClient } = require('../slack/slack.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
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

const slackUsersGet = async (
  credsPayload,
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
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const users = [];
  let cursor;

  for (;;) {
    const response = await fetchClient.fetch({
      requestPayload: {
        url: '/users.list',
        method: 'get',
        params: {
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
          message: payload?.error || 'users.list failed',
          details: payload,
        },
      };
    }

    for (const user of payload.members || []) {
      if (!includeDeleted && user.deleted) {
        continue;
      }
      if (!includeBots && (user.is_bot || user.id === 'USLACKBOT')) {
        continue;
      }
      const digested = digestUser(user);
      if (digested) {
        users.push(digested);
      }
    }

    cursor = payload.response_metadata?.next_cursor;
    if (!cursor) {
      break;
    }
  }

  return {
    ok: true,
    data: users,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  slackUsersGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/slackUsersGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "slack" }
  }'
*/