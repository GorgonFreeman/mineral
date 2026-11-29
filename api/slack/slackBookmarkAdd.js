// https://docs.slack.dev/reference/methods/bookmarks.add

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { slackClient } = require('../slack/slack.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['channelId'],
  ['title'],
  ['link'],
]);

const slackBookmarkAdd = async (
  credsPayload,
  channelId,
  title,
  link,
  {
    useTokenType = 'user',
    inspect = false,
    fetchClient = slackClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    channelId,
    title,
    link,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const response = await fetchClient.fetch({
    requestPayload: {
      url: '/bookmarks.add',
      method: 'post',
      body: {
        channel_id: channelId,
        title,
        type: 'link',
        link,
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
        message: payload?.error || 'bookmarks.add failed',
      },
    };
  }

  return {
    ok: true,
    data: payload.bookmark,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  slackBookmarkAdd,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/slackBookmarkAdd" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "slack" },
    "channelId": "CXXXXXXXX",
    "title": "Linear project",
    "link": "https://linear.app/...",
    "options": {
      "useTokenType": "user"
    }
  }'
*/