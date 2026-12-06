// https://docs.slack.dev/reference/methods/conversations.history

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { slackClient } = require('../slack/slack.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['channel'],
]);

const slackConversationsHistoryGet = async (
  credsPayload,
  channel,
  {
    latest,
    oldest,
    inclusive,
    limit,
    cursor,
    useTokenType = 'bot',
    inspect = false,
    fetchClient = slackClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    channel,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const searchParams = new URLSearchParams({
    channel,
    ...latest != null && { latest: String(latest) },
    ...oldest != null && { oldest: String(oldest) },
    ...inclusive != null && { inclusive: String(inclusive) },
    ...limit != null && { limit: String(limit) },
    ...cursor && { cursor },
  });

  const response = await fetchClient.fetch({
    requestPayload: {
      url: `/conversations.history?${ searchParams }`,
      method: 'get',
    },
    context: {
      credsPayload,
      useTokenType,
    },
    inspect,
  });

  return response;
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  slackConversationsHistoryGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/slackConversationsHistoryGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "slack" },
    "channel": "C0C4BSHKF50",
    "options": {
      "latest": "1796594441.536619",
      "oldest": "1796594441.536619",
      "inclusive": true,
      "limit": 1,
      "useTokenType": "user"
    }
  }'
*/
