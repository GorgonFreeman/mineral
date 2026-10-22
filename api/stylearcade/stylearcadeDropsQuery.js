// https://stylearcade.gitlab.io/api-docs/range-plan

const { ArgsWarden, getWithLocalCachedFile } = require('../utils');
const { credsValidator } = require('../validators');
const {
  stylearcadeClient,
  stylearcadeRecordsDigester,
} = require('../stylearcade/stylearcade.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const stylearcadeDropsQuery = async (
  credsPayload,
  {
    drop,
    updated_since,
    useLocalCachedFile,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const body = {
    ...drop !== undefined && { drop },
    ...updated_since !== undefined && { updated_since },
  };

  return getWithLocalCachedFile(
    useLocalCachedFile,
    async () => {
      const response = await stylearcadeClient.fetch({
        requestPayload: {
          url: '/drops/query',
          method: 'POST',
          body,
        },
        context: {
          credsPayload,
        },
      });

      if (!response?.ok) {
        return response;
      }

      return {
        ok: true,
        data: stylearcadeRecordsDigester(response.data),
      };
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  stylearcadeDropsQuery,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/stylearcadeDropsQuery" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "stylearcade" },
    "options": {
      "drop": {
        "colourFamily": "RED"
      }
    }
  }'
*/
