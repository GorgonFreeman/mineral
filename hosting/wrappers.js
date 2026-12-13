const crypto = require('crypto');
const { HOSTED } = require('../api/constants');

// Constant-time string compare. Hashing first gives equal-length buffers,
// so timingSafeEqual never throws and the key's length isn't leaked either.
const safeEqual = (a, b) => {
  const hash = (value) => crypto.createHash('sha256').update(String(value ?? '')).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
};

const requireHostedApiKey = async (req) => {
  if (!HOSTED) {
    return;
  }

  const expectedKey = process.env.HOSTED_API_KEY;
  if (!expectedKey || !safeEqual(req.headers['x-api-key'], expectedKey)) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Unauthorized',
        statusCode: 401,
      },
    };
  }
};

const allowCrossOriginCallsAndHandleOptions = async (req, res) => {
  const { origin } = req.headers;

  res.setHeader('Access-Control-Allow-Origin', origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key, x-wf-token, x-wf-value, x-wf-app');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return { handled: true };
  }
};

module.exports = {
  requireHostedApiKey,
  allowCrossOriginCallsAndHandleOptions,
};
