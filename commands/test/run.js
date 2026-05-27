const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated } = require('../../services/authService');
const { runTestJob } = require('../../services/copadoApi');

const run = new Command('run');

run
  .description('Trigger a CRT test job execution')
  .option('--suite <job-id>', 'Test suite / job ID to run')
  .option('--job <job-id>', 'Alias for --suite')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    const jobId = options.suite || options.job;
    if (!jobId) {
      console.error(chalk.red('✘ Provide a job ID with --suite <id> or --job <id>'));
      process.exit(1);
    }

    try {
      const result = await runTestJob(jobId);

      if (options.json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }

      console.log(chalk.green(`✔ Test job triggered: ${chalk.bold(jobId)}`));
      console.log(`  Execution ID : ${chalk.cyan(result.executionId)}`);
      console.log(`  Status       : ${chalk.yellow(result.status)}`);
      console.log('');
      console.log(chalk.dim(`  Poll status with: copado-hx test status --execution ${result.executionId}`));
    } catch (err) {
      console.error(chalk.red(`✘ Failed to run test job: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = run;
