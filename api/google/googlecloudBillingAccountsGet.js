// https://cloud.google.com/billing/docs/reference/rest/v1/billingAccounts/list

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleCloudBilling, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const googlecloudBillingAccountsGet = async (
  credsPayload,
  {
    filter,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleCloudBilling(credsPayload);

  if (error) {
    return error;
  }

  return googleApiCall(async () => {
    const billingAccounts = [];
    let pageToken;
    do {
      const { data } = await client.billingAccounts.list({
        pageSize: 100,
        ...filter && { filter },
        ...pageToken && { pageToken },
      });
      billingAccounts.push(...(data.billingAccounts ?? []));
      pageToken = data.nextPageToken;
    } while (pageToken);
    return billingAccounts;
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudBillingAccountsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudBillingAccountsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" }
  }'
*/
