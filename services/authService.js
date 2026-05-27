const fs = require('fs');
const path = require('path');
const os = require('os');

const CREDENTIALS_FILE = path.join(os.homedir(), '.copado-hx-credentials.json');

function saveCredentials(data) {
  fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(data, null, 2), { mode: 0o600 });
}

function loadCredentials() {
  if (!fs.existsSync(CREDENTIALS_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(CREDENTIALS_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function deleteCredentials() {
  if (fs.existsSync(CREDENTIALS_FILE)) {
    fs.unlinkSync(CREDENTIALS_FILE);
  }
}

function isAuthenticated() {
  const creds = loadCredentials();
  return creds !== null && !!creds.token;
}

function saveContext(storyId) {
  const creds = loadCredentials() || {};
  saveCredentials({ ...creds, currentStory: storyId });
}

function loadContext() {
  const creds = loadCredentials();
  return creds?.currentStory || null;
}

function clearContext() {
  const creds = loadCredentials();
  if (creds) {
    const { currentStory, ...rest } = creds;
    saveCredentials(rest);
  }
}

module.exports = {
  saveCredentials, loadCredentials, deleteCredentials, isAuthenticated,
  saveContext, loadContext, clearContext,
};
