const fs = require('fs');
const http = require('http');
const {
  respondJson,
  errorToReadable,
  getRequestBody,
  argsFromBody,
  funcApi,
  statusCodeFromResult,
  listenOrOfferKillPort,
} = require('./server.utils');
const { getWorkspace, setWorkspace, loadWorkspaceEnv } = require('./api/workspace');
const { syncSharedCreds } = require('./api/sharedCreds');
const { HOSTED } = require('./api/constants');
const { Timer } = require('./api/utils');
const { getMineralConfig } = require('./cli');
const { getFuncApiConfig } = require('./hosting/hosting.utils');
const { MINERAL_API_DIR } = require('./hosting/handlerPaths');

const getConfig = (options = {}) => ({
  ...getMineralConfig(options),
  host_mode: Boolean(options.host_mode),
});

// --- Handler discovery ---

const isHandlerFile = (fileName) => {
  if (!fileName.endsWith('.js')) {
    return false;
  }

  if (fileName.startsWith('_')) {
    return false;
  }

  if (fileName.endsWith('.utils.js')) {
    return false;
  }

  return true;
};

const routeNameFromFile = (filePath) => {
  const fileName = filePath.split('/').pop();
  return fileName.slice(0, -3);
};

const listJsFiles = (directory) => {
  if (!fs.existsSync(directory)) {
    return [];
  }

  const files = [];
  const entries = fs.readdirSync(directory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = `${ directory }/${ entry.name }`;

    if (entry.isDirectory()) {
      files.push(...listJsFiles(entryPath));
      continue;
    }

    if (entry.isFile() && isHandlerFile(entry.name)) {
      files.push(entryPath);
    }
  }

  return files;
};

const directoriesToScan = ({
  workspace,
  api_dirs,
}) => {
  const extraDirs = api_dirs.map((dir) => (
    dir.startsWith('/')
      ? dir
      : `${ workspace }/${ dir }`
  ));

  // Skip dirs that resolve to the same place, e.g. workspace api/ when running inside mineral itself.
  const seen = new Set();

  return [MINERAL_API_DIR, ...extraDirs].filter((dir) => {
    const realDir = fs.existsSync(dir) ? fs.realpathSync(dir) : dir;
    if (seen.has(realDir)) {
      return false;
    }
    seen.add(realDir);
    return true;
  });
};

const addHandlerFromFile = (filePath, handlers, apiScanRoot) => {
  const moduleExports = require(filePath);
  if (!moduleExports || typeof moduleExports !== 'object') {
    return;
  }

  const routeName = routeNameFromFile(filePath);
  const handlerFn = moduleExports[routeName];
  if (typeof handlerFn !== 'function') {
    return;
  }

  const funcApiConfig = getFuncApiConfig({
    moduleExports,
    routeName,
  });

  const route = `/${ routeName }`;
  const existing = handlers.get(route);

  if (existing && existing.apiScanRoot === apiScanRoot) {
    throw new Error(`Duplicate route '${ route }' from ${ filePath } and ${ existing.filePath }`);
  }

  handlers.set(route, {
    apiScanRoot,
    filePath,
    routeName,
    handler: funcApiConfig ? funcApi(handlerFn, funcApiConfig) : handlerFn,
    usesFuncApi: Boolean(funcApiConfig),
  });
};

const loadHandlers = (config) => {
  const handlers = new Map();

  for (const apiScanRoot of directoriesToScan(config)) {
    for (const filePath of listJsFiles(apiScanRoot)) {
      addHandlerFromFile(filePath, handlers, apiScanRoot);
    }
  }

  return handlers;
};

// --- HTTP ---

const createServer = (handlers) => http.createServer(async (req, res) => {
  const timer = HOSTED ? null : new Timer();
  const route = (req.url || '/').split('?')[0];

  try {
    if (req.method === 'GET' && req.url === '/') {
      respondJson(res, 200, {
        ok: true,
        data: {
          routes: [...handlers.keys()].sort(),
          workspace: getWorkspace(),
        },
      });
      return;
    }

    const handler = handlers.get(route);
    if (!handler) {
      respondJson(res, 404, {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: `No handler found for route ${ route }`,
        },
      });
      return;
    }

    const body = await getRequestBody(req);
    const args = argsFromBody(body);
    const result = handler.usesFuncApi
      ? await handler.handler({ req, res, body, args })
      : await handler.handler(...args);

    if (result === undefined) {
      respondJson(res, 200, { ok: true });
      return;
    }

    respondJson(res, statusCodeFromResult(result), result);
  } catch (error) {
    respondJson(res, 500, {
      ok: false,
      error: {
        code: 'UNHANDLED_ERROR',
        message: 'Unhandled server error.',
        details: errorToReadable(error),
      },
    });
  } finally {
    if (timer) {
      const routeName = route.replace(/^\//, '') || '/';
      console.log(`${ routeName } took ${ timer.getTime({ readable: true }) }`);
    }
  }
});

// --- Start ---

let server = null;
let handlers = null;

const logStartup = ({
  port,
  workspace,
  api_dirs,
  handlers: routeHandlers,
}) => {
  console.log(`Mineral server running on port ${ port }`);
  console.log(`Workspace: ${ workspace }`);

  if (api_dirs.length) {
    console.log('Extra API dirs:', api_dirs.join(', '));
  }
  
  /*
  console.log('Registered routes:');
  for (const route of [...routeHandlers.keys()].sort()) {
    console.log(route);
  }
  */
};

const startServer = async (options = {}) => {
  const config = getConfig(options);

  setWorkspace(config.workspace);
  loadWorkspaceEnv();
  await syncSharedCreds();

  handlers = loadHandlers(config);
  server = createServer(handlers);

  listenOrOfferKillPort(server, config.port, () => logStartup({
    ...config,
    handlers,
  }));

  return server;
};

module.exports = {
  startServer,
  loadHandlers,
  MINERAL_API_DIR,
  get server() {
    if (!server) {
      startServer();
    }

    return server;
  },
  get handlers() {
    if (!handlers) {
      startServer();
    }

    return handlers;
  },
};

if (require.main === module) {
  startServer();
}
