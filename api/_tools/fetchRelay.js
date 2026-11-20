const { ArgsWarden, customFetch, valueProvided } = require('../utils');

const argsWarden = new ArgsWarden([
  ['customFetchArgs', valueProvided],
]);

const fetchRelay = async (customFetchArgs) => {
  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    customFetchArgs,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return customFetch(...customFetchArgs);
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  fetchRelay,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/fetchRelay" \
  -H "Content-Type: application/json" \
  -d '{
    "customFetchArgs": [
      "https://apis.bleckmann.com/warehousing/inventory",
      {
        "params": { "limit": 1 },
        "headers": { "x-api-key": "YOUR_KEY" }
      }
    ]
  }'
*/
