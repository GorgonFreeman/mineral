// https://cloud.google.com/scheduler/docs/reference/rest/v1/projects.locations.jobs/list
// Lists Cloud Scheduler jobs across projects, with an estimate of runs per 30 days

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleCloudClient, mapWithConcurrency, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['projectIds', (ids) => Array.isArray(ids) && ids.length > 0],
]);

const NAMES = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6,
};

// Parses one cron field into a Set of allowed values
const parseCronField = (field, min, max) => {
  const values = new Set();
  for (const part of field.toLowerCase().split(',')) {
    const [rangePart, stepPart] = part.split('/');
    const step = stepPart ? parseInt(stepPart, 10) : 1;
    let start = min;
    let end = max;
    if (rangePart !== '*') {
      const [a, b] = rangePart.split('-').map((v) => (NAMES[v] ?? parseInt(v, 10)));
      start = a;
      end = b ?? (stepPart ? max : a);
    }
    for (let v = start; v <= end; v += step) {
      values.add(max === 7 && v === 7 ? 0 : v);
    }
  }
  return values;
};

// Estimates how many times a standard 5-field cron fires in 30 days (null if unparseable)
const estimateRunsPer30Days = (schedule) => {
  try {
    const fields = schedule.trim().split(/\s+/);
    if (fields.length !== 5) {
      return null;
    }
    const [minF, hourF, domF, monF, dowF] = fields;
    const minutes = parseCronField(minF, 0, 59);
    const hours = parseCronField(hourF, 0, 23);
    const doms = parseCronField(domF, 1, 31);
    const months = parseCronField(monF, 1, 12);
    const dows = parseCronField(dowF, 0, 7);
    const domRestricted = domF !== '*';
    const dowRestricted = dowF !== '*';
    let runs = 0;
    const start = Date.UTC(2026, 0, 1);
    for (let day = 0; day < 30; day++) {
      const d = new Date(start + day * 86400000);
      if (!months.has(d.getUTCMonth() + 1)) {
        continue;
      }
      const domOk = doms.has(d.getUTCDate());
      const dowOk = dows.has(d.getUTCDay());
      const dayOk = domRestricted && dowRestricted ? (domOk || dowOk) : (domOk && dowOk);
      if (dayOk) {
        runs += hours.size * minutes.size;
      }
    }
    return runs;
  } catch {
    return null;
  }
};

const flattenJob = (projectId, location, job) => ({
  projectId,
  location,
  jobName: job.name.split('/').pop(),
  state: job.state,
  schedule: job.schedule,
  timeZone: job.timeZone,
  runsPer30Days: job.state === 'ENABLED' ? estimateRunsPer30Days(job.schedule) : 0,
  targetType: job.httpTarget ? 'http' : job.pubsubTarget ? 'pubsub' : job.appEngineHttpTarget ? 'appengine' : 'unknown',
  target: job.httpTarget?.uri ?? job.pubsubTarget?.topicName ?? job.appEngineHttpTarget?.relativeUri,
  lastAttemptTime: job.lastAttemptTime,
  lastStatusCode: job.status?.code ?? 0,
  name: job.name,
});

const googlecloudSchedulerJobsGet = async (
  credsPayload,
  projectIds,
  {
    locations, // default: every location the project offers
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

  const { client, error } = await getGoogleCloudClient(credsPayload, 'cloudscheduler', 'v1');

  if (error) {
    return error;
  }

  return googleApiCall(async () => {
    const jobs = [];
    const errors = [];
    await mapWithConcurrency(projectIds, concurrency, async (projectId) => {
      try {
        const locationIds = locations ?? (
          (await client.projects.locations.list({ name: `projects/${ projectId }`, pageSize: 1000 }))
            .data.locations ?? []
        ).map((l) => l.locationId);
        await Promise.all(locationIds.map(async (location) => {
          let pageToken;
          try {
            do {
              const { data } = await client.projects.locations.jobs.list({
                parent: `projects/${ projectId }/locations/${ location }`,
                pageSize: 500,
                ...pageToken && { pageToken },
              });
              jobs.push(...(data.jobs ?? []).map((job) => flattenJob(projectId, location, job)));
              pageToken = data.nextPageToken;
            } while (pageToken);
          } catch (err) {
            errors.push({ projectId, location, message: err.message });
          }
        }));
      } catch (err) {
        errors.push({ projectId, message: err.message });
      }
    });
    jobs.sort((a, b) => (b.runsPer30Days ?? 0) - (a.runsPer30Days ?? 0));
    return { count: jobs.length, jobs, errors };
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudSchedulerJobsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudSchedulerJobsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "projectIds": ["team-rocket-cloud"],
    "options": { "locations": ["asia-northeast1"] }
  }'
*/
