// https://dev.tapcart.com/reference/push-api

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const pushPayloadValidator = (pushPayload) => {
  return valueProvided(pushPayload?.message)
    && valueProvided(pushPayload?.destination)
    && valueProvided(pushPayload?.customSegmentId);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['pushPayload', pushPayloadValidator],
]);

const tapcartPushCustomSegmentCreate = async (
  credsPayload,
  pushPayload,
  {
    appId,
    partnerName,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    pushPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const {
    message,
    destination,
    customSegmentId,
    title,
    scheduled,
    timezone,
    channel,
    destinationType,
    attachment,
    inboxDisplayDurationDays,
    appId: pushPayloadAppId,
  } = pushPayload;

  const appIdResponse = await resolveAppIdFromCreds({
    appId: appId || pushPayloadAppId,
    credsPayload,
  });
  if (!appIdResponse.ok) {
    return appIdResponse;
  }
  ({ data: appId } = appIdResponse);

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/push/custom-segment',
      body: {
        appId,
        message,
        destination,
        customSegmentId,
        ...valueProvided(title) && { title },
        ...valueProvided(scheduled) && { scheduled },
        ...valueProvided(timezone) && { timezone },
        ...valueProvided(channel) && { channel },
        ...valueProvided(destinationType) && { destinationType },
        ...valueProvided(attachment) && { attachment },
        ...valueProvided(inboxDisplayDurationDays) && { inboxDisplayDurationDays },
      },
    },
    context: {
      credsPayload,
      appId,
      ...valueProvided(partnerName) && { partnerName },
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tapcartPushCustomSegmentCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartPushCustomSegmentCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "pushPayload": {
      "title": "Weekend drop",
      "message": "20% off ends Sunday — tap to shop.",
      "destination": "/collections?id=477473997115",
      "customSegmentId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "channel": "both_push_and_inbox"
    }
  }'
*/
