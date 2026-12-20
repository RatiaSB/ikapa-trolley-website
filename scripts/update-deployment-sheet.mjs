import { execFileSync } from 'node:child_process';
import { createSign } from 'node:crypto';

const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
const range = process.env.GOOGLE_SHEETS_RANGE || "'Deployments'!A:H";
const retryCount = 5;

function required(name, value) {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function base64Url(value) {
  return Buffer.from(value).toString('base64url');
}

async function accessToken(serviceAccount) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64Url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: serviceAccount.token_uri || 'https://oauth2.googleapis.com/token',
    iat: issuedAt,
    exp: issuedAt + 3600
  }));
  const unsigned = `${header}.${claims}`;
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const assertion = `${unsigned}.${signer.sign(serviceAccount.private_key).toString('base64url')}`;
  const tokenUrl = serviceAccount.token_uri || 'https://oauth2.googleapis.com/token';

  for (let attempt = 1; attempt <= retryCount; attempt += 1) {
    try {
      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion
        }),
        signal: AbortSignal.timeout(15_000)
      });
      const body = await response.json();
      if (!response.ok) {
        const error = new Error(`Google OAuth token request returned HTTP ${response.status}: ${JSON.stringify(body)}`);
        error.status = response.status;
        throw error;
      }
      return body.access_token;
    } catch (error) {
      const retryable = !error.status || error.status === 408 || error.status === 429 || error.status >= 500;
      if (!retryable || attempt === retryCount) {
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, 500 * (2 ** (attempt - 1))));
    }
  }
  throw new Error('Unable to obtain a Google Sheets access token.');
}

async function sheetsRequest(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...options.headers
    },
    signal: AbortSignal.timeout(15_000)
  });
  const body = await response.json();
  if (!response.ok) {
    const error = new Error(`Google Sheets API returned HTTP ${response.status}: ${JSON.stringify(body)}`);
    error.status = response.status;
    throw error;
  }
  return body;
}

async function values(token, method, body) {
  const encodedRange = encodeURIComponent(range);
  const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}`;
  if (method === 'GET') {
    return sheetsRequest(baseUrl, token);
  }
  return sheetsRequest(`${baseUrl}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, token, {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

async function recordDeployment() {
  required('GITHUB_SHA', process.env.GITHUB_SHA);
  required('GITHUB_RUN_ID', process.env.GITHUB_RUN_ID);
  const serviceAccount = JSON.parse(required('GOOGLE_SERVICE_ACCOUNT_JSON', serviceAccountJson));
  required('GOOGLE_SHEETS_SPREADSHEET_ID', spreadsheetId);
  required('DEPLOY_STATUS', process.env.DEPLOY_STATUS);
  if (!serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error('Google service account JSON must include client_email and private_key.');
  }

  const token = await accessToken(serviceAccount);
  const sha = process.env.GITHUB_SHA;
  const runId = process.env.GITHUB_RUN_ID;
  const eventKey = `${sha}:${runId}`;
  const commitMessage = execFileSync('git', ['show', '-s', '--format=%s', sha], {
    encoding: 'utf8'
  }).trim();
  const runUrl = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${runId}`;
  const row = [
    eventKey,
    sha,
    commitMessage,
    process.env.DEPLOY_STATUS,
    new Date().toISOString(),
    process.env.SITE_URL || '',
    process.env.DEPLOY_URL || '',
    runUrl
  ];

  for (let attempt = 1; attempt <= retryCount; attempt += 1) {
    try {
      const existing = await values(token, 'GET');
      if ((existing.values || []).some(existingRow => existingRow[0] === eventKey)) {
        console.info(`Deployment record ${eventKey} already exists; skipping duplicate.`);
        return;
      }

      await values(token, 'POST', { values: [row] });
      console.info(`Recorded ${process.env.DEPLOY_STATUS} deployment for ${sha}.`);
      return;
    } catch (error) {
      const retryable = !error.status || error.status === 408 || error.status === 429 || error.status >= 500;
      if (!retryable || attempt === retryCount) {
        throw error;
      }
      console.error(`Google Sheets attempt ${attempt}/${retryCount} failed: ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, 500 * (2 ** (attempt - 1))));
    }
  }
}

await recordDeployment();
