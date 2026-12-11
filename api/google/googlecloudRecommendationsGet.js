// https://cloud.google.com/recommender/docs/reference/rest/v1/projects.locations.recommenders.recommendations/list
// https://cloud.google.com/recommender/docs/recommenders

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleRecommender, googleApiCall } = require('../google/google.utils');

// Recommender IDs by the location scope they are listed under
const DEFAULT_RECOMMENDERS = {
  global: [
    'google.resourcemanager.projectUtilization.Recommender',
  ],
  region: [
    'google.compute.address.IdleResourceRecommender',
    'google.cloudsql.instance.IdleRecommender',
    'google.cloudsql.instance.OverprovisionedRecommender',
    'google.run.service.CostRecommender',
  ],
  zone: [
    'google.compute.instance.IdleResourceRecommender',
    'google.compute.instance.MachineTypeRecommender',
    'google.compute.disk.IdleResourceRecommender',
  ],
};

const DEFAULT_REGIONS = ['australia-southeast1', 'us-central1'];
const DEFAULT_ZONE_SUFFIXES = ['a', 'b', 'c'];

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['projectIds', (ids) => Array.isArray(ids) && ids.length > 0],
]);

const moneyToNumber = (money) => {
  if (!money) {
    return null;
  }
  return Number(money.units ?? 0) + (money.nanos ?? 0) / 1e9;
};

const flattenRecommendation = (projectId, recommenderId, location, rec) => {
  const cost = rec.primaryImpact?.costProjection;
  const monthlyFactor = cost?.duration
    ? (30 * 24 * 60 * 60) / parseInt(cost.duration, 10)
    : null;
  const projectedCost = moneyToNumber(cost?.cost);
  return {
    projectId,
    location,
    recommenderId,
    subtype: rec.recommenderSubtype,
    description: rec.description,
    resource: rec.content?.overview?.resourceName ?? rec.content?.overview?.resource,
    priority: rec.priority,
    state: rec.stateInfo?.state,
    category: rec.primaryImpact?.category,
    currency: cost?.cost?.currencyCode,
    // costProjection is negative for savings; expressed per 30 days
    monthlySaving: projectedCost !== null && monthlyFactor
      ? Math.round(-projectedCost * monthlyFactor * 100) / 100
      : null,
    lastRefreshTime: rec.lastRefreshTime,
    name: rec.name,
  };
};

const googlecloudRecommendationsGet = async (
  credsPayload,
  projectIds,
  {
    regions = DEFAULT_REGIONS,
    zones, // default: each region + a/b/c
    recommenders = DEFAULT_RECOMMENDERS,
    includeInactive = false,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    projectIds,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleRecommender(credsPayload);

  if (error) {
    return error;
  }

  const zoneList = zones ?? regions.flatMap((r) => DEFAULT_ZONE_SUFFIXES.map((s) => `${ r }-${ s }`));
  const targets = [
    ...(recommenders.global ?? []).map((id) => ['global', id]),
    ...(recommenders.region ?? []).flatMap((id) => regions.map((loc) => [loc, id])),
    ...(recommenders.zone ?? []).flatMap((id) => zoneList.map((loc) => [loc, id])),
  ];

  return googleApiCall(async () => {
    const recommendations = [];
    const errors = [];

    const listOne = async (projectId, location, recommenderId) => {
      const parent = `projects/${ projectId }/locations/${ location }/recommenders/${ recommenderId }`;
      let pageToken;
      try {
        do {
          const { data } = await client.projects.locations.recommenders.recommendations.list({
            parent,
            pageSize: 1000,
            ...!includeInactive && { filter: 'stateInfo.state = ACTIVE' },
            ...pageToken && { pageToken },
          });
          for (const rec of data.recommendations ?? []) {
            recommendations.push(flattenRecommendation(projectId, recommenderId, location, rec));
          }
          pageToken = data.nextPageToken;
        } while (pageToken);
      } catch (err) {
        errors.push({ projectId, location, recommenderId, message: err.message });
      }
    };

    for (const projectId of projectIds) {
      await Promise.all(targets.map(([location, recommenderId]) => listOne(projectId, location, recommenderId)));
    }

    recommendations.sort((a, b) => (b.monthlySaving ?? 0) - (a.monthlySaving ?? 0));
    const totalMonthlySaving = Math.round(
      recommendations.reduce((sum, r) => sum + (r.monthlySaving ?? 0), 0) * 100,
    ) / 100;

    return { totalMonthlySaving, count: recommendations.length, recommendations, errors };
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudRecommendationsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudRecommendationsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "projectIds": ["team-rocket-cloud"],
    "options": {
      "regions": ["asia-northeast1", "asia-northeast2"]
    }
  }'
*/
