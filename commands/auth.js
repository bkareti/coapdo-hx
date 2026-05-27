const { Command } = require('commander');
const chalk = require('chalk');
const { saveCredentials, loadCredentials, deleteCredentials } = require('../services/authService');
const { webLogin } = require('../services/oauthService');
const { getConfig } = require('../config/index');

const auth = new Command('auth');
auth.description('Manage authentication with the Copado platform');

// copado-hx auth login
// With --token  → direct token auth (CI-friendly)
// Without token → OAuth browser flow
auth
  .command('login')
  .description('Authenticate with Copado (browser OAuth or --token for CI)')
  .option('--token <api-token>', 'API token for non-interactive / CI login')
  .option('--instance-url <url>', 'Copado instance URL')
  .option('--client-id <id>', 'OAuth Connected App client ID (required for browser login)')
  .option('--client-secret <secret>', 'OAuth Connected App client secret (required for browser login)')
  .action(async (options) => {
    const config = getConfig();
    const instanceUrl = options.instanceUrl || config.instanceUrl || 'https://login.salesforce.com';

    // ── Token-based login (CI mode) ──────────────────────────────────────────
    if (options.token) {
      saveCredentials({ token: options.token, instanceUrl });
      console.log(chalk.green('✔ Logged in successfully.'));
      console.log(chalk.dim(`  Instance : ${instanceUrl}`));
      console.log(chalk.dim('  Auth     : API token'));
      return;
    }

    // ── Web OAuth flow ────────────────────────────────────────────────────────
    const clientId     = options.clientId     || config.clientId;
    const clientSecret = options.clientSecret || config.clientSecret;

    if (!clientId || !clientSecret) {
      console.error(chalk.red('✘ Browser login requires --client-id and --client-secret'));
      console.error(chalk.dim('  Or set "clientId" and "clientSecret" in .copado-hx.json'));
      console.error(chalk.dim('  For token-based login use: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    try {
      const creds = await webLogin({ instanceUrl, clientId, clientSecret });
      saveCredentials({ token: creds.token, instanceUrl: creds.instanceUrl });
      console.log(chalk.green('\n✔ Logged in successfully via browser.'));
      console.log(chalk.dim(`  Instance : ${creds.instanceUrl}`));
      console.log(chalk.dim('  Auth     : OAuth web flow'));
    } catch (err) {
      console.error(chalk.red(`✘ Login failed: ${err.message}`));
      process.exit(1);
    }
  });

// copado-hx auth status
auth
  .command('status')
  .description('Show current authentication status')
  .action(() => {
    const creds = loadCredentials();
    if (!creds) {
      console.log(chalk.yellow('✘ Not authenticated. Run: copado-hx auth login'));
      process.exit(1);
    }
    console.log(chalk.green('✔ Authenticated'));
    console.log(chalk.dim(`  Instance : ${creds.instanceUrl}`));
  });

// copado-hx auth logout
auth
  .command('logout')
  .description('Remove stored credentials')
  .action(() => {
    deleteCredentials();
    console.log(chalk.green('✔ Logged out. Credentials removed.'));
  });

module.exports = auth;
