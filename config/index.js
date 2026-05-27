const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(process.cwd(), '.copado-hx.json');

function getConfig() {
  if (!fs.existsSync(CONFIG_FILE)) {
    return { mode: 'mock', instanceUrl: 'https://app.copado.com' };
  }
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch {
    return { mode: 'mock', instanceUrl: 'https://app.copado.com' };
  }
}

function isMockMode() {
  return getConfig().mode === 'mock';
}

module.exports = { getConfig, isMockMode };
