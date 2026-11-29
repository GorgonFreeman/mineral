// https://docs.slack.dev/reference/methods/conversations.list

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { slackClient } = require('../slack/slack.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const digestChannel = (channel) => {
  if (!channel) {
    return null;
  }

  return {
    id: channel.id,
    name: channel.name,
    isPrivate: Boolean(channel.is_private),
    isArchived: Boolean(channel.is_archived),
    numMembers: channel.num_members,
  };
};

const slackConversationsList = async (
  credsPayload,
  {
    types = 'public_channel,private_channel',
    excludeArchived = true,
    channelName,
    limit = 200,
    useTokenType = 'user',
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

  const normalizedChannelName = channelName
    ? String(channelName).replace(/^#/, '')
    : null;

  const channels = [];
  let cursor;

  for (;;) {
    const response = await fetchClient.fetch({
      requestPayload: {
        url: '/conversations.list',
        method: 'get',
        params: {
          types,
          exclude_archived: excludeArchived,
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
          message: payload?.error || 'conversations.list failed',
        },
      };
    }

    for (const channel of payload.channels || []) {
      const digested = digestChannel(channel);
      if (!digested) {
        continue;
      }
      if (normalizedChannelName && digested.name !== normalizedChannelName) {
        continue;
      }
      channels.push(digested);
    }

    if (normalizedChannelName && channels.length) {
      break;
    }

    cursor = payload.response_metadata?.next_cursor;
    if (!cursor) {
      break;
    }
  }

  return {
    ok: true,
    data: {
      channels,
    },
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  slackConversationsList,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/slackConversationsList" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "slack" },
    "options": {
      "channelName": "project_baddest_global",
      "useTokenType": "user"
    }
  }'
*/