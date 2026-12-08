const fs = require('fs');
const path = require('path');

const MINERAL_ROOT = fs.realpathSync(path.resolve(__dirname, '..'));
const MINERAL_API_DIR = path.join(MINERAL_ROOT, 'api');

const realDir = (dir) => (
  fs.existsSync(dir)
    ? fs.realpathSync(dir)
    : path.resolve(dir)
);

const getRequirePathForHandler = (handler, workspace) => {
  const workspaceDir = realDir(workspace);
  const { filePath } = handler;
  const workingInMineral = workspaceDir === MINERAL_ROOT;

  // Check mineral first: with pnpm, the installed package's real path sits inside the workspace (node_modules/.pnpm/...).
  if (!workingInMineral && filePath.startsWith(`${ MINERAL_API_DIR }/`)) {
    const relativePath = filePath.slice(MINERAL_API_DIR.length + 1);
    return `@foxtware/mineral/api/${ relativePath }`;
  }

  if (filePath.startsWith(`${ workspaceDir }/`)) {
    return `./${ filePath.slice(workspaceDir.length + 1) }`;
  }

  throw new Error(`Handler "${ handler.routeName }" is not in workspace or mineral api dirs`);
};

module.exports = {
  MINERAL_API_DIR,
  getRequirePathForHandler,
};
