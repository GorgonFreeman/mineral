// https://linear.app/developers/graphql

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { linearClient } = require('../linear/linear.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['input'],
]);

const linearWorkflowStateCreate = async (
  credsPayload,
  input,
  {
    inspect = false,
    fetchClient = linearClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    input,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      body: {
        query: `
          mutation WorkflowStateCreate(
            $input: WorkflowStateCreateInput!
          ) {
            workflowStateCreate(input: $input) {
              success
              workflowState {
                id
                name
                type
                color
                position
              }
            }
          }
        `,
        variables: {
          input,
        },
      },
    },
    context: {
      credsPayload,
      resultPath: 'data.workflowStateCreate',
    },
    inspect,
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  linearWorkflowStateCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/linearWorkflowStateCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "linear" },
    "input": {
      "name": "Documentation",
      "teamId": "f2387dcd-61ac-49aa-8d7a-7f62a0b5cca0",
      "type": "started",
      "color": "#56CCF2",
      "position": 2.5
    }
  }'
*/
