const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');
const dotenv = require('dotenv');

const mineralRoot = path.join(__dirname, '..');
const packageJsonPath = path.join(mineralRoot, 'package.json');

dotenv.config({ path: path.join(mineralRoot, '.env'), });

const readPackageJson = () => JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

const writePackageJson = (packageJson) => {
  fs.writeFileSync(packageJsonPath, `${ JSON.stringify(packageJson, null, 2) }\n`);
};

const parseVersion = (version) => version.split('.').map((part) => Number(part) || 0);

const isVersionGreater = (left, right) => {
  const [leftMajor, leftMinor, leftPatch] = parseVersion(left);
  const [rightMajor, rightMinor, rightPatch] = parseVersion(right);

  if (leftMajor !== rightMajor) {
    return leftMajor > rightMajor;
  }

  if (leftMinor !== rightMinor) {
    return leftMinor > rightMinor;
  }

  return leftPatch > rightPatch;
};

const bumpPatch = (version) => {
  const [major, minor, patch] = parseVersion(version);
  return [major, minor, patch + 1].join('.');
};

const pnpmEnv = () => ({
  ...process.env,
});

const getPublishedVersion = () => {
  try {
    return execSync('pnpm view @foxtware/mineral version', {
      cwd: mineralRoot,
      encoding: 'utf8',
      env: pnpmEnv(),
    }).trim();
  } catch {
    return '';
  }
};

const ask = async (question) => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const answer = await new Promise((resolve) => {
    rl.question(question, resolve);
  });

  rl.close();
  return answer.trim();
};

const askWithDefault = async (question, defaultAnswer) => {
  const answer = await ask(`${ question } [${ defaultAnswer }] `);
  return answer || defaultAnswer;
};

const otpFromArgv = () => {
  const otpArg = process.argv.find((arg) => arg.startsWith('--otp='));
  if (otpArg) {
    return otpArg.slice('--otp='.length).trim();
  }

  const otpFlagIndex = process.argv.indexOf('--otp');
  if (otpFlagIndex !== -1) {
    return String(process.argv[otpFlagIndex + 1] || '').trim();
  }

  return '';
};

// Prefer CLI, then NPM_OTP / npm_config_otp. Prompt only when publish requires it.
const resolveOtp = async ({ forcePrompt = false } = {}) => {
  const fromEnvOrArg = otpFromArgv() || process.env.NPM_OTP || process.env.npm_config_otp || '';
  if (fromEnvOrArg) {
    return fromEnvOrArg;
  }

  if (!forcePrompt || !process.stdin.isTTY) {
    return '';
  }

  return ask('npm one-time password (OTP): ');
};

const isOtpRequired = (message) => (
  message.includes('EOTP')
  || message.includes('one-time password')
  || message.includes('OTP')
  || message.includes('two-factor')
  || message.includes('2FA')
);

const applyNpmToken = () => {
  const token = (process.env.NPM_TOKEN || '').trim();
  if (!token) {
    return null;
  }

  const npmrcPath = path.join(os.tmpdir(), `foxtware-mineral-npmrc-${ process.pid }`);
  fs.writeFileSync(
    npmrcPath,
    `//registry.npmjs.org/:_authToken=${ token }\n`,
    { mode: 0o600, },
  );
  process.env.npm_config_userconfig = npmrcPath;
  return npmrcPath;
};

const ensureLoggedIn = () => {
  try {
    const whoami = execSync('pnpm whoami', {
      cwd: mineralRoot,
      encoding: 'utf8',
      stdio: 'pipe',
      env: pnpmEnv(),
    }).trim();
    console.log(`pnpm whoami: ${ whoami }`);
  } catch {
    if (process.env.NPM_TOKEN) {
      throw new Error(
        'NPM_TOKEN is set in mineral/.env but pnpm whoami failed. Check the token can access @foxtware/mineral.',
      );
    }

    console.log('Not logged in to npm. Running `pnpm login`…');
    execSync('pnpm login', {
      cwd: mineralRoot,
      stdio: 'inherit',
      env: pnpmEnv(),
    });

    try {
      execSync('pnpm whoami', {
        cwd: mineralRoot,
        encoding: 'utf8',
        stdio: 'pipe',
        env: pnpmEnv(),
      });
    } catch {
      throw new Error(
        'Still not logged in to npm. Set NPM_TOKEN in mineral/.env (automation token preferred) or run pnpm login.',
      );
    }
  }
};

const tryPublish = ({ otp } = {}) => {
  // --no-git-checks: mineral lives in a monorepo subtree, not its own git root.
  const publishCommand = otp
    ? `pnpm publish --no-git-checks --otp=${ otp }`
    : 'pnpm publish --no-git-checks';

  try {
    const output = execSync(publishCommand, {
      cwd: mineralRoot,
      encoding: 'utf8',
      stdio: ['inherit', 'pipe', 'pipe'],
      env: pnpmEnv(),
    });

    if (output) {
      process.stdout.write(output);
    }

    return { ok: true, };
  } catch (error) {
    const stderr = error?.stderr?.toString?.() || '';
    const stdout = error?.stdout?.toString?.() || '';

    if (stdout) {
      process.stdout.write(stdout);
    }
    if (stderr) {
      process.stderr.write(stderr);
    }

    const message = `${ stderr }\n${ stdout }\n${ error?.message || '' }`;
    const isStagedConflict = message.includes('E409')
      || message.includes('previously staged version')
      || message.includes('Cannot publish over previously staged');

    if (isStagedConflict) {
      return { ok: false, stagedConflict: true, };
    }

    if (isOtpRequired(message)) {
      return { ok: false, otpRequired: true, };
    }

    throw error;
  }
};

const publish = async () => {
  const npmrcPath = applyNpmToken();

  try {
    ensureLoggedIn();

    const packageJson = readPackageJson();
    const localVersion = packageJson.version;
    const publishedVersion = getPublishedVersion();

    let version = localVersion;

    const localIsAhead = publishedVersion && isVersionGreater(localVersion, publishedVersion);

    if (!localIsAhead) {
      const latestVersion = publishedVersion || localVersion;
      const suggestedVersion = bumpPatch(latestVersion);
      version = await askWithDefault('What version should we use?', suggestedVersion);
    }

    let otp = await resolveOtp();
    const maxAttempts = 5;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      packageJson.version = version;
      writePackageJson(packageJson);

      const result = tryPublish({ otp, });

      if (result.ok) {
        console.log(`Published @foxtware/mineral@${ version }`);
        return;
      }

      if (result.otpRequired) {
        otp = await resolveOtp({ forcePrompt: true, });
        if (!otp) {
          throw new Error(
            'pnpm publish requires a one-time password. Use an automation NPM_TOKEN in mineral/.env, or pass --otp=XXXXXX / NPM_OTP=XXXXXX.',
          );
        }
        attempt -= 1;
        continue;
      }

      const nextVersion = bumpPatch(version);
      console.log(
        `Version ${ version } was previously staged on npm. Bumping to ${ nextVersion } and retrying…`,
      );
      version = nextVersion;
    }

    throw new Error(`Failed to publish after ${ maxAttempts } version attempts.`);
  } finally {
    if (npmrcPath) {
      try {
        fs.unlinkSync(npmrcPath);
      } catch {
        // ignore cleanup failures
      }
    }
  }
};

publish().catch((error) => {
  console.error(error);
  process.exit(1);
});
