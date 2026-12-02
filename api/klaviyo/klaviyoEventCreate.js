// https://developers.klaviyo.com/en/reference/create_event

const { ArgsWarden, objHasAny } = require('../utils');
const { credsValidator } = require('../validators');
const { klaviyoClient } = require('../klaviyo/klaviyo.utils');

const profileRefValidator = (profileRef) => {
  return objHasAny(profileRef, ['email', 'phoneNumber', 'externalId'])
    || Boolean(profileRef?.id);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['metricName'],
  ['profileRef', profileRefValidator],
]);

const klaviyoEventCreate = async (
  credsPayload,
  metricName,
  profileRef,
  {
    apiVersion,
    properties = {},
    time,
    value,
    valueCurrency,
    uniqueId,
    fetchClient = klaviyoClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    metricName,
    profileRef,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const {
    id: profileId,
    email,
    phoneNumber,
    externalId,
    ...profileAttributes
  } = profileRef;

  const profileData = profileId
    ? {
      type: 'profile',
      id: profileId,
    }
    : {
      type: 'profile',
      attributes: {
        ...(email && { email }),
        ...(phoneNumber && { phone_number: phoneNumber }),
        ...(externalId && { external_id: externalId }),
        ...profileAttributes,
      },
    };

  const body = {
    data: {
      type: 'event',
      attributes: {
        properties,
        ...(time && { time }),
        ...(value !== undefined && { value }),
        ...(valueCurrency && { value_currency: valueCurrency }),
        ...(uniqueId && { unique_id: uniqueId }),
        metric: {
          data: {
            type: 'metric',
            attributes: {
              name: metricName,
            },
          },
        },
        profile: {
          data: profileData,
        },
      },
    },
  };

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/events',
      body,
    },
    context: {
      credsPayload,
      apiVersion,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  klaviyoEventCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/klaviyoEventCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "klaviyo" },
    "metricName": "Test Mineral Event",
    "profileRef": { "email": "john@whitefoxboutique.com" },
    "options": {
      "properties": { "source": "mineral" }
    }
  }'
*/