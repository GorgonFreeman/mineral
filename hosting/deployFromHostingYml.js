const fs = require('fs');
const { setWorkspace, loadWorkspaceEnv } = require('../api/workspace');
const choicy = require('choicy');
const { getMineralConfig } = require('../cli');
const { loadHandlers } = require('../server');
const {
  readHostingYml,
  ensureWorkspaceEnvForDeploy,
  resolveHostedHandlersForDeploy,
  functionUsesWrapper,
} = require('./hosting.utils');
const { writeHostedJs } = require('./generateHosted');
const { execCommand } = require('./execCommand');
const { formatSetEnvVarsForGcloud, shellQuoteSingle } = require('./setEnvVarsGcloud');

const GCLOUD_NODEJS_MAX_MAJOR = 24;

const gcloudRuntimeFromCurrentNode = () => {
  const localMajor = Number.parseInt(process.versions.node.split('.')[0], 10);
  const effective = Number.isNaN(localMajor) ? GCLOUD_NODEJS_MAX_MAJOR : localMajor;
  const major = Math.min(effective, GCLOUD_NODEJS_MAX_MAJOR);
  return `nodejs${ major }`;
};

const getHostConfig = (options = {}) => getMineralConfig(options);

const LOCAL_DEPENDENCY_PREFIXES = [
  'link:',
  'file:',
  'workspace:',
];

// A workspace linked to local mineral (ulm) can't be deployed: its package.json points at a folder the cloud doesn't have.
const assertMineralIsPackage = (workspace) => {
  const packageJsonPath = `${ workspace.replace(/\/$/, '') }/package.json`;
  if (!fs.existsSync(packageJsonPath)) {
    return;
  }

  const { name, dependencies = {}, devDependencies = {} } = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  if (name === '@foxtware/mineral') {
    return;
  }

  const spec = dependencies['@foxtware/mineral'] ?? devDependencies['@foxtware/mineral'];
  if (spec && LOCAL_DEPENDENCY_PREFIXES.some((prefix) => spec.startsWith(prefix))) {
    throw new Error(
      `@foxtware/mineral is linked locally ("${ spec }"). Switch back to the package before hosting, e.g. pnpm run upm`,
    );
  }
};

const getDeployArgs = () => {
  const args = process.argv.slice(2);
  const deployArgs = [];

  for (let index = 0; index < args.length; index++) {
    const arg = args[index];

    if (arg === 'host') {
      continue;
    }

    if (arg === '--workspace' || arg === '--api_dirs' || arg === '--port') {
      index++;
      continue;
    }

    if (arg.startsWith('--workspace=') || arg.startsWith('--api_dirs=') || arg.startsWith('--port=')) {
      continue;
    }

    deployArgs.push(arg);
  }

  return deployArgs;
};

const handlerByRouteName = (handlers) => {
  const byName = new Map();

  for (const handler of handlers.values()) {
    byName.set(handler.routeName, handler);
  }

  return byName;
};

const deployFunction = async ({
  functionName,
  functionConfig,
  googleCloudInfo,
  workspace,
}) => {
  const config = {
    ...googleCloudInfo,
    ...functionConfig,
  };

  let {
    project,
    region,
    trigger = 'http',
    runtime = gcloudRuntimeFromCurrentNode(),
    allow_unauthenticated: allowUnauthenticated = true,
    gen2 = true,
    set_env_vars: extraSetEnvVars,
    entry_point,
    schedules,
    groups,
    before_wrappers,
    after_wrappers,
    include_creds_paths,
    source,
    env,
    ...gcloudArgs
  } = config;

  const envParts = ['HOSTED=true'];

  if (extraSetEnvVars) {
    envParts.push(extraSetEnvVars);
  }

  const rawSetEnvVars = envParts.join(',');
  const setEnvVarsForGcloud = formatSetEnvVarsForGcloud(rawSetEnvVars);

  const deployCommand = [
    `gcloud functions deploy ${ functionName }`,
    `--project ${ project }`,
    `--region ${ region }`,
    `--source ${ shellQuoteSingle(workspace) }`,
    `--entry-point ${ functionName }`,
    `--trigger-${ trigger }`,
    `--runtime ${ runtime }`,
    `--set-env-vars ${ shellQuoteSingle(setEnvVarsForGcloud) }`,
    ...(allowUnauthenticated ? ['--allow-unauthenticated'] : []),
    ...(gen2 ? ['--gen2'] : []),
    ...Object.entries(gcloudArgs).map(([key, value]) => `--${ key.replaceAll('_', '-') } ${ value }`),
  ].join(' ');

  console.log(deployCommand);

  try {
    await execCommand(deployCommand, { interactive: true });
  } catch (error) {
    console.error(`Error deploying function ${ functionName }:`, error);
    return;
  }

  if (!schedules?.length) {
    return;
  }

  const requiresHostedApiKey = functionUsesWrapper(functionConfig, 'requireHostedApiKey');
  const hostedApiKey = process.env.HOSTED_API_KEY;

  for (const schedule of schedules) {
    const {
      name: jobName,
      schedule: jobSchedule,
      http_method: jobHttpMethod = 'POST',
      headers: jobHeaders = '',
      message_body: jobMessageBody,
      ...schedulerArgs
    } = schedule;

    let schedulerHeaders = jobHeaders;
    if (requiresHostedApiKey && hostedApiKey) {
      schedulerHeaders = schedulerHeaders ? `${ schedulerHeaders },` : '';
      schedulerHeaders += `x-api-key=${ hostedApiKey }`;
    }

    try {
      const checkCommand = `gcloud scheduler jobs describe ${ jobName } --project=${ project } --location=${ region } 2>/dev/null || echo "NOT_FOUND"`;
      const checkResult = await execCommand(checkCommand);
      const jobExists = !checkResult.stdout.includes('NOT_FOUND');

      const schedulerCommand = [
        jobExists ? `gcloud scheduler jobs update http ${ jobName }` : `gcloud scheduler jobs create http ${ jobName }`,
        `--schedule="${ jobSchedule }"`,
        `--uri="https://${ region }-${ project }.cloudfunctions.net/${ functionName }"`,
        `--http-method=${ jobHttpMethod }`,
        `--project=${ project }`,
        `--location=${ region }`,
        jobExists ? `--update-headers ${ schedulerHeaders }` : `--headers ${ schedulerHeaders }`,
        ...(jobMessageBody ? [`--message-body '${ jobMessageBody }'`] : []),
        ...Object.entries(schedulerArgs).map(([key, value]) => `--${ key.replaceAll('_', '-') } ${ value }`),
      ].join(' ');

      console.log(schedulerCommand);
      await execCommand(schedulerCommand, { interactive: true });
    } catch (error) {
      console.error(`Error handling scheduler job ${ jobName }:`, error);
    }
  }
};

const deployFromHostingYml = async (options = {}) => {
  const config = getHostConfig(options);
  assertMineralIsPackage(config.workspace);
  setWorkspace(config.workspace);
  loadWorkspaceEnv();

  const hostingConfig = readHostingYml(config.workspace);
  const {
    google_cloud_info: googleCloudInfo,
    functions = {},
    groups = {},
  } = hostingConfig;

  if (!googleCloudInfo?.project || !googleCloudInfo?.region) {
    throw new Error('hosting/.hosting.yml requires google_cloud_info.project and google_cloud_info.region');
  }

  const handlers = loadHandlers({
    ...config,
    host_mode: true,
  });
  const handlersByName = handlerByRouteName(handlers);
  const hostedHandlers = resolveHostedHandlersForDeploy({
    functions,
    workspace: config.workspace,
    handlersByName,
  });

  writeHostedJs({
    workspace: config.workspace,
    hostedHandlers,
  });

  const deployArgs = getDeployArgs();

  const deployOne = async (functionName) => {
    if (!functions[functionName]) {
      console.log(`Function ${ functionName } not found in hosting/.hosting.yml, skipping`);
      return;
    }

    const functionConfig = functions[functionName];
    const includeCredsPaths = Array.isArray(functionConfig.include_creds_paths)
      ? functionConfig.include_creds_paths
      : undefined;

    await ensureWorkspaceEnvForDeploy(config.workspace, { includeCredsPaths });

    await deployFunction({
      functionName,
      functionConfig,
      googleCloudInfo,
      workspace: config.workspace,
    });
  };

  if (deployArgs.includes('group')) {
    const groupNames = Object.keys(groups);
    if (!groupNames.length) {
      console.log('No groups defined in hosting/.hosting.yml');
      return;
    }

    const selectedGroup = await choicy(groupNames, {
      question: 'Which group would you like to deploy?',
      oneChoice: true,
    });
    for (const functionName of groups[selectedGroup] || []) {
      await deployOne(functionName);
    }
    return;
  }

  if (deployArgs.includes('function')) {
    const functionNames = Object.keys(functions);
    if (!functionNames.length) {
      console.log('No functions defined in hosting/.hosting.yml');
      return;
    }

    const selectedFunction = await choicy(functionNames, {
      question: 'Which function would you like to deploy?',
      oneChoice: true,
    });
    await deployOne(selectedFunction);
    return;
  }

  if (deployArgs.includes('all')) {
    for (const functionName of Object.keys(functions)) {
      await deployOne(functionName);
    }
    return;
  }

  console.log(`
Usage (from workspace repo):
  mineral host all
  mineral host function
  mineral host group
`);
};

if (require.main === module) {
  deployFromHostingYml().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = {
  deployFromHostingYml,
  getHostConfig,
};
