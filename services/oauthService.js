const http = require('http');
const { exec } = require('child_process');
const { getConfig } = require('../config/index');

const CALLBACK_PORT = 7654;
const CALLBACK_URL  = `http://localhost:${CALLBACK_PORT}/callback`;

// Opens a URL in the default browser cross-platform
function openBrowser(url) {
  const cmd = process.platform === 'darwin' ? 'open'
    : process.platform === 'win32' ? 'start'
    : 'xdg-open';
  exec(`${cmd} "${url}"`);
}

// Builds the Salesforce OAuth authorization URL
function buildAuthUrl(instanceUrl, clientId) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id:     clientId,
    redirect_uri:  CALLBACK_URL,
  });
  return `${instanceUrl}/services/oauth2/authorize?${params.toString()}`;
}

// Starts a local HTTP server, waits for the OAuth callback, returns the auth code
function waitForCallback() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, `http://localhost:${CALLBACK_PORT}`);
      const code  = url.searchParams.get('code');
      const error = url.searchParams.get('error');

      res.writeHead(200, { 'Content-Type': 'text/html' });
      if (code) {
        res.end('<h2>Authentication successful! You can close this tab.</h2>');
        server.close();
        resolve(code);
      } else {
        res.end(`<h2>Authentication failed: ${error}</h2>`);
        server.close();
        reject(new Error(`OAuth error: ${error}`));
      }
    });

    server.listen(CALLBACK_PORT, () => {});
    server.on('error', reject);
  });
}

// Exchanges the auth code for an access token
async function exchangeCodeForToken(instanceUrl, clientId, clientSecret, code) {
  const axios = require('axios');
  const params = new URLSearchParams({
    grant_type:    'authorization_code',
    code,
    client_id:     clientId,
    client_secret: clientSecret,
    redirect_uri:  CALLBACK_URL,
  });
  const { data } = await axios.post(
    `${instanceUrl}/services/oauth2/token`,
    params.toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );
  return data; // { access_token, instance_url, ... }
}

// Full web login flow
async function webLogin({ instanceUrl, clientId, clientSecret }) {
  const authUrl = buildAuthUrl(instanceUrl, clientId);
  console.log(`  Opening browser for authentication...`);
  console.log(`  If the browser doesn't open, visit:\n  ${authUrl}\n`);
  openBrowser(authUrl);

  const code = await waitForCallback();
  const tokenData = await exchangeCodeForToken(instanceUrl, clientId, clientSecret, code);
  return {
    token:       tokenData.access_token,
    instanceUrl: tokenData.instance_url || instanceUrl,
  };
}

module.exports = { webLogin, CALLBACK_URL };
