// https://cloud.google.com/billing/docs/reference/rest/v1/billingAccounts.projects/list

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleCloudBilling, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['billingAccountId', (id) => typeof id === 'string' && id.length > 0],
]);

const googlecloudBillingProjectsGet = async (
  credsPayload,
  billingAccountId,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    billingAccountId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleCloudBilling(credsPayload);

  if (error) {
    return error;
  }

  const name = billingAccountId.startsWith('billingAccounts/')
    ? billingAccountId
    : `billingAccounts/${ billingAccountId }`;

  return googleApiCall(async () => {
    const projectBillingInfo = [];
    let pageToken;
    do {
      const { data } = await client.billingAccounts.projects.list({
        name,
        pageSize: 100,
        ...pageToken && { pageToken },
      });
      projectBillingInfo.push(...(data.projectBillingInfo ?? []));
      pageToken = data.nextPageToken;
    } while (pageToken);
    return projectBillingInfo;
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudBillingProjectsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudBillingProjectsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "billingAccountId": "012345-6789AB-CDEF01"
  }'
*/
