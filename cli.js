const fs = require('fs');
const path = require('path');

const CONFIG_FILE_NAME = 'mineral.config.js';
const DEFAULT_API_DIR = 'api';
const DEFAULT_PORT = 8000;

const MINERAL_ROOT = fs.realpathSync(path.resolve(__dirname));

const splitCommaList = (value = '') => value
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const readCliFlag = (flag) => {
  const args = process.argv.slice(2);
  const equalsPrefix = `${ flag }=`;

  for (let index = 0; index < args.length; index++) {
    if (args[index].startsWith(equalsPrefix)) {
      return args[index].slice(equalsPrefix.length);
    }

    if (args[index] === flag) {
      return args[index + 1];
    }
  }
};

// Turn ".", "geode", or "/full/path" into an absolute directory.
const toAbsoluteDir = (dir, base = process.cwd()) => {
  if (!dir || dir === '.') {
    return base;
  }

  return path.resolve(base, dir);
};

// Workspace: --workspace flag > MINERAL_WORKSPACE > the directory the command is run from.
const getWorkspaceDir = (options = {}) => toAbsoluteDir(
  options.workspace
    ?? readCliFlag('--workspace')
    ?? process.env.MINERAL_WORKSPACE
    ?? process.cwd(),
);

// Optional mineral.config.js in the workspace. Exports an object, or a function returning one.
const loadConfigFile = (workspace) => {
  const configPath = path.join(workspace, CONFIG_FILE_NAME);

  if (!fs.existsSync(configPath)) {
    return {};
  }

  const exported = require(configPath);
  const config = typeof exported === 'function'
    ? exported()
    : exported;

  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error(`${ CONFIG_FILE_NAME } must export an object (or a function returning one)`);
  }

  return config;
};

const toList = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  return Array.isArray(value)
    ? value
    : splitCommaList(String(value));
};

// Extra API dirs: options > --api_dirs > MINERAL_API_DIRS > mineral.config.js > ./api if it exists.
const resolveApiDirs = (options, fileConfig, workspace) => {
  if (options.api_dirs) {
    return toList(options.api_dirs);
  }

  const fromCli = readCliFlag('--api_dirs');
  if (fromCli) {
    return splitCommaList(fromCli);
  }

  if (process.env.MINERAL_API_DIRS) {
    return splitCommaList(process.env.MINERAL_API_DIRS);
  }

  if (fileConfig.api_dirs) {
    return toList(fileConfig.api_dirs);
  }

  // Inside mineral itself, api/ is mineral's own and is always served.
  if (fs.existsSync(workspace) && fs.realpathSync(workspace) === MINERAL_ROOT) {
    return [];
  }

  return fs.existsSync(path.join(workspace, DEFAULT_API_DIR))
    ? [DEFAULT_API_DIR]
    : [];
};

// Port: options > --port > PORT > mineral.config.js (port, or serve_port for `mineral serve`) > default.
const resolvePort = (options, fileConfig) => {
  const {
    port_key: portKey = 'port',
    default_port: defaultPort = DEFAULT_PORT,
  } = options;

  return Number(
    options.port
      ?? readCliFlag('--port')
      ?? process.env.PORT
      ?? fileConfig[portKey]
      ?? defaultPort,
  );
};

const getMineralConfig = (options = {}) => {
  const workspace = getWorkspaceDir(options);
  const fileConfig = loadConfigFile(workspace);

  return {
    workspace,
    api_dirs: resolveApiDirs(options, fileConfig, workspace),
    port: resolvePort(options, fileConfig),
    watch_paths: toList(fileConfig.watch_paths) ?? [],
  };
};

const getApiDirs = (options = {}) => getMineralConfig(options).api_dirs;

// True when mineral is running from source (ulm link, or mineral itself) rather than an installed package.
const isLocalMineral = () => !MINERAL_ROOT.split(path.sep).includes('node_modules');

module.exports = {
  CONFIG_FILE_NAME,
  MINERAL_ROOT,
  splitCommaList,
  readCliFlag,
  toAbsoluteDir,
  getWorkspaceDir,
  loadConfigFile,
  getMineralConfig,
  getApiDirs,
  isLocalMineral,
};
