const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated, loadContext } = require('../services/authService');
const { promoteStory } = require('../services/copadoApi');

const promote = new Command('promote');

promote
  .description('Promote a user story to the next environment')
  .requiredOption('--env <name>', 'Target environment (e.g. UAT, SIT, PROD)')
  .option('--validate', 'Run a validation-only deployment — no actual deploy', false)
  .option('--us <story-id>', 'Override the working story ID')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    const storyId = options.us || loadContext();
    if (!storyId) {
      console.error(chalk.yellow('✘ No working story set. Run: copado-hx story set --id <id>  or use --us <id>'));
      process.exit(1);
    }

    // Safety guard: PROD requires explicit --validate or human awareness
    if (options.env.toUpperCase() === 'PROD' && !options.validate) {
      console.log(chalk.yellow(`\n⚠  You are about to deploy to PROD for story ${chalk.bold(storyId)}.`));
      console.log(chalk.yellow('   To run a validation-only deployment first, use --validate.'));
      console.log(chalk.yellow('   Proceeding with actual PROD deployment...\n'));
    }

    const action = options.validate ? 'Validation' : 'Promotion';

    try {
      const result = await promoteStory({
        storyId,
        env: options.env,
        validateOnly: options.validate,
      });

      if (options.json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }

      console.log(chalk.green(`✔ ${action} triggered for ${chalk.bold(storyId)} → ${chalk.bold(options.env)}`));
      console.log(`  Promotion ID     : ${chalk.cyan(result.promotionId)}`);
      console.log(`  Job Execution ID : ${chalk.cyan(result.jobExecutionId)}`);
      console.log(`  Status           : ${chalk.yellow(result.status)}`);
      console.log('');
      console.log(chalk.dim(`  Poll status with: copado-hx status --job ${result.jobExecutionId}`));
    } catch (err) {
      console.error(chalk.red(`✘ ${action} failed: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = promote;
