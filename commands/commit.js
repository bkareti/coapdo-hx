const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated, loadContext } = require('../services/authService');
const { commitChanges } = require('../services/copadoApi');

const commit = new Command('commit');

commit
  .description('Commit metadata changes from the current user story')
  .option('--message <msg>', 'Commit message')
  .option('--us <story-id>', 'Override the working story ID')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    // --us flag overrides the stored context
    const storyId = options.us || loadContext();
    if (!storyId) {
      console.error(chalk.yellow('✘ No working story set. Run: copado-hx story set --id <id>  or use --us <id>'));
      process.exit(1);
    }

    const message = options.message || `chore: commit from copado-hx for ${storyId}`;

    try {
      const result = await commitChanges({ storyId, message });

      if (options.json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }

      console.log(chalk.green(`✔ Commit triggered for ${chalk.bold(storyId)}`));
      console.log(`  Commit ID : ${chalk.cyan(result.commitId)}`);
      console.log(`  Status    : ${chalk.yellow(result.status)}`);
      console.log(`  Message   : ${chalk.dim(message)}`);
      if (result.filesCommitted?.length) {
        console.log(`  Files     :`);
        result.filesCommitted.forEach(f => console.log(`    ${chalk.dim(f)}`));
      }
    } catch (err) {
      console.error(chalk.red(`✘ Commit failed: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = commit;
