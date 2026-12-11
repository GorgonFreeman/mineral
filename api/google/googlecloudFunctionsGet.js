// https://cloud.google.com/functions/docs/reference/rest/v2/projects.locations.functions/list
// Lists Cloud Run functions (gen1 + gen2) across projects with their sizing and trigger config

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleCloudClient, mapWithConcurrency, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['projectIds', (ids) => Array.isArray(ids) && ids.length > 0],
]);

const flattenFunction = (projectId, fn) => {
  const [, , , location, , functionName] = fn.name.split('/');
  const sc = fn.serviceConfig ?? {};
  const et = fn.eventTrigger;
  return {
    projectId,
    location,
    functionName,
    environment: fn.environment,
    state: fn.state,
    runtime: fn.buildConfig?.runtime,
    memory: sc.availableMemory,
    cpu: sc.availableCpu,
    minInstances: sc.minInstanceCount ?? 0,
    maxInstances: sc.maxInstanceCount,
    concurrency: sc.maxInstanceRequestConcurrency,
    timeoutSeconds: sc.timeoutSeconds,
    trigger: et ? (et.eventType ?? 'event') : 'http',
    triggerResource: et?.pubsubTopic ?? et?.eventFilters?.map((f) => `${ f.attribute }=${ f.value }`).join(',') ?? sc.uri,
    service: sc.service?.split('/').pop(),
    updateTime: fn.updateTime,
    name: fn.name,
  };
};

const googlecloudFunctionsGet = async (
  credsPayload,
  projectIds,
  {
    concurrency = 8,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    projectIds,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleCloudClient(credsPayload, 'cloudfunctions', 'v2');

  if (error) {
    return error;
  }

  return googleApiCall(async () => {
    const functions = [];
    const errors = [];
    await mapWithConcurrency(projectIds, concurrency, async (projectId) => {
      let pageToken;
      try {
        do {
          const { data } = await client.projects.locations.functions.list({
            parent: `projects/${ projectId }/locations/-`,
            pageSize: 1000,
            ...pageToken && { pageToken },
          });
          functions.push(...(data.functions ?? []).map((fn) => flattenFunction(projectId, fn)));
          pageToken = data.nextPageToken;
        } while (pageToken);
      } catch (err) {
        errors.push({ projectId, message: err.message });
      }
    });
    return { count: functions.length, functions, errors };
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudFunctionsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudFunctionsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "projectIds": ["team-rocket-cloud"]
  }'
*/
