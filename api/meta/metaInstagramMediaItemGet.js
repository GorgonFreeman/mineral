// https://developers.facebook.com/docs/instagram-api/reference/ig-media

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { metaClient } = require('../meta/meta.utils');
const { DEFAULT_MEDIA_FIELDS } = require('../meta/meta.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['mediaId'],
]);

const metaInstagramMediaItemGet = async (
  credsPayload,
  mediaId,
  {
    fields = DEFAULT_MEDIA_FIELDS,
    apiVersion,
    fetchClient = metaClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    mediaId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const response = await fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/${ mediaId }`,
      params: {
        fields,
      },
    },
    context: {
      credsPayload,
      apiVersion,
    },
  });

  if (!response?.ok) {
    return response;
  }

  return {
    ok: true,
    data: response.data,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  metaInstagramMediaItemGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/metaInstagramMediaItemGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "meta" },
    "mediaId": "17895695668004550"
  }'
*/