#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const {
  CONFIG_FILE_NAME,
  MINERAL_ROOT,
  getMineralConfig,
  isLocalMineral,
} = require('../cli');

const BIN_PATH = __filename;
const SERVE_DEFAULT_PORT = 8100;

const [command = 'help', ...commandArgs] = process.argv.slice(2);

const exitOnError = (promise) => Promise.resolve(promise).catch((error) => {
  console.error(error?.message || error);
  process.exit(1);
});

const mineralSourceLabel = () => {
  const { version } = require('../package.json');

  return isLocalMineral()
    ? `local (${ MINERAL_ROOT })`
    : `package ${ version }`;
};

// Mineral source files to watch when running from a local checkout (ulm, or mineral itself).
const mineralWatchPaths = () => [
  'api',
  'bin',
  'hosting',
  'cli.js',
  'server.js',
  'server.utils.js',
].map((relativePath) => path.join(MINERAL_ROOT, relativePath));

const workspaceWatchPaths = (config) => [
  ...config.api_dirs,
  'hosting',
  '.creds.yml',
  '.env',
  CONFIG_FILE_NAME,
  ...config.watch_paths,
].map((relativePath) => path.resolve(config.workspace, relativePath));

// Re-runs this bin with `childCommand` under `node --watch`, restarting on changes.
const runWatched = (childCommand) => {
  const config = getMineralConfig();

  const watchPaths = [...new Set([
    ...workspaceWatchPaths(config),
    ...(isLocalMineral() ? mineralWatchPaths() : []),
  ])].filter((watchPath) => fs.existsSync(watchPath));

  console.log(`Mineral: ${ mineralSourceLabel() }`);

  const child = spawn(
    process.execPath,
    [
      '--watch',
      ...watchPaths.map((watchPath) => `--watch-path=${ watchPath }`),
      BIN_PATH,
      childCommand,
      '--workspace', config.workspace,
      '--port', String(config.port),
      ...commandArgs,
    ],
    {
      stdio: 'inherit',
    },
  );

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => child.kill(signal));
  }

  child.on('exit', (code) => process.exit(code ?? 0));
};

const runTunnel = () => {
  const { port } = getMineralConfig();
  const child = spawn('ngrok', ['http', `http://localhost:${ port }`], { stdio: 'inherit' });

  child.on('error', (error) => {
    if (error.code === 'ENOENT') {
      console.error('ngrok not found — add it to your project: pnpm add -D ngrok');
    } else {
      console.error(error.message);
    }
    process.exit(1);
  });

  child.on('exit', (code) => process.exit(code ?? 0));
};

const printHelp = () => {
  console.log(`
Usage: mineral <command> [--workspace <dir>] [--api_dirs <a,b>] [--port <n>]

Commands:
  dev            serve all routes on port 8000, restarting on changes
  serve          serve all routes on port ${ SERVE_DEFAULT_PORT }, no watching
  preview        serve hosted functions only, with wrappers, restarting on changes
  host <mode>    deploy hosted functions to Google Cloud (mode: all | function | group)
  new            scaffold a new function from an example template
  tunnel         expose the dev port with ngrok
  creds_to_env   copy .creds.yml into CREDS in .env
  spin_off <dir> scaffold a new mineral workspace

Workspace defaults to the directory you run the command from.
Defaults can be overridden in ${ CONFIG_FILE_NAME } in the workspace:
  module.exports = { api_dirs: ['api'], port: 8000, serve_port: 8100, watch_paths: [] };
`);
};

const commands = {
  dev: () => runWatched('serve:watched'),
  preview: () => runWatched('preview:watched'),
  hosting_preview: () => commands.preview(),

  'serve:watched': () => exitOnError(require('../server').startServer()),
  'preview:watched': () => exitOnError(require('../hosting/hostingPreview').startHostingPreview()),

  serve: () => {
    console.log(`Mineral: ${ mineralSourceLabel() }`);
    const { port } = getMineralConfig({
      port_key: 'serve_port',
      default_port: SERVE_DEFAULT_PORT,
    });
    return exitOnError(require('../server').startServer({ port }));
  },

  host: () => {
    console.log(`Mineral: ${ mineralSourceLabel() }`);
    return exitOnError(require('../hosting/deployFromHostingYml').deployFromHostingYml());
  },

  new: () => exitOnError(require('../_build_scripts/createNewFunction').createNewFunction(commandArgs)),

  tunnel: runTunnel,

  creds_to_env: () => {
    const { workspace } = getMineralConfig();
    const { copyCredsToEnv } = require('../hosting/copyCredsToEnv');
    return exitOnError(
      copyCredsToEnv(workspace).then(() => console.log('Copied CREDS from .creds.yml to .env')),
    );
  },

  spin_off: () => exitOnError(require('../_build_scripts/spinOff').spinOff(commandArgs)),

  help: printHelp,
  '--help': printHelp,
  '-h': printHelp,
};

const run = commands[command];

if (!run) {
  console.error(`Unknown command: ${ command }`);
  printHelp();
  process.exit(1);
}

run();
