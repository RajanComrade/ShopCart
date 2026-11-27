const fs = require('fs');
const http = require('http');
const https = require('https');
const path = require('path');

const parseEnvFile = (filePath) => {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    result[key] = value;
  }
  return result;
};

const backendEnv = parseEnvFile(path.join(__dirname, '..', 'backend', '.env'));
const frontendEnv = parseEnvFile(path.join(__dirname, '..', 'frontend', '.env'));

const port = process.env.PORT || backendEnv.PORT || '5001';
const targetBase = (
  process.env.VITE_API_PROXY_TARGET
  || frontendEnv.VITE_API_PROXY_TARGET
  || `http://127.0.0.1:${port}`
).replace(/\/+$/, '');

const healthUrl = new URL(`${targetBase}/api/health`);
if (healthUrl.hostname === 'localhost') {
  healthUrl.hostname = '127.0.0.1';
}

const TIMEOUT_MS = 25000;
const POLL_INTERVAL_MS = 250;
const startTime = Date.now();

const checkHealth = () => new Promise((resolve) => {
  const client = healthUrl.protocol === 'https:' ? https : http;
  const req = client.get(healthUrl, { timeout: 2000 }, (res) => {
    let body = '';
    res.on('data', (chunk) => {
      body += chunk;
    });
    res.on('end', () => {
      if (res.statusCode !== 200) {
        return resolve(false);
      }
      try {
        const parsed = JSON.parse(body);
        return resolve(parsed.dbReady !== false);
      } catch {
        return resolve(true);
      }
    });
  });

  req.on('error', () => resolve(false));
  req.on('timeout', () => {
    req.destroy();
    resolve(false);
  });
});

(async () => {
  console.log(`Waiting for backend at ${healthUrl.origin} before launching frontend...`);
  while (Date.now() - startTime < TIMEOUT_MS) {
    if (await checkHealth()) {
      console.log('Backend and database are ready. Starting frontend...');
      process.exit(0);
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }

  console.error(`Timed out waiting for backend at ${healthUrl.origin} after ${TIMEOUT_MS / 1000}s.`);
  process.exit(1);
})();
