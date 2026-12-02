// https://www.gotolstoy.com/openapi.json — video-service/searchVodAssetsByProductId

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { tolstoyClient } = require('../tolstoy/tolstoy.utils');
const { MAX_VOD_PAGE_SIZE } = require('../tolstoy/tolstoy.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['productId'],
]);

const tolstoyVideoSearchByProductId = async (
  credsPayload,
  productId,
  {
    from = 0,
    size = MAX_VOD_PAGE_SIZE,
    projectFolderFilter,
    fetchClient = tolstoyClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    productId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/video-service/searchVodAssetsByProductId',
      body: {
        productId: String(productId),
        from,
        size: Math.min(size, MAX_VOD_PAGE_SIZE),
        ...(projectFolderFilter && { projectFolderFilter }),
      },
    },
    context: {
      credsPayload,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tolstoyVideoSearchByProductId,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tolstoyVideoSearchByProductId" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tolstoy" },
    "productId": "1234567890",
    "options": { "from": 0, "size": 20 }
  }'
*/