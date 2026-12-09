// https://linear.app/developers/graphql

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { linearClient } = require('../linear/linear.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['id'],
  ['input'],
]);

const linearWorkflowStateUpdate = async (
  credsPayload,
  id,
  input,
  {
    inspect = false,
    fetchClient = linearClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    id,
    input,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      body: {
        query: `
          mutation WorkflowStateUpdate(
            $id: String!
            $input: WorkflowStateUpdateInput!
          ) {
            workflowStateUpdate(id: $id, input: $input) {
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
          id,
          input,
        },
      },
    },
    context: {
      credsPayload,
      resultPath: 'data.workflowStateUpdate',
    },
    inspect,
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  linearWorkflowStateUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/linearWorkflowStateUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "linear" },
    "id": "39767950-fe8b-4dcd-bf83-b754304fd865",
    "input": {
      "position": 3013
    }
  }'
*/
