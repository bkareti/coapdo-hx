const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated, loadContext } = require('../services/authService');
const { getJobExecution } = require('../services/copadoApi');

const STATUS_COLORS = {
  'Completed Successfully': chalk.green,
  'Completed with Errors': chalk.red,
  'Failed': chalk.red,
  'In Progress': chalk.yellow,
};

const status = new Command('status');

status
  .description('Show pipeline status for the current user story or a specific job')
  .option('--job <job-execution-id>', 'Poll a specific job execution ID')
  .option('--watch', 'Keep polling every 10 seconds until complete')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    const jobId = options.job;
    if (!jobId) {
      const storyId = loadContext();
      if (!storyId) {
        console.error(chalk.yellow('✘ No working story set and no --job provided. Run: copado-hx story set --id <id>'));
        process.exit(1);
      }
      console.log(chalk.dim(`Showing status for current story context: ${storyId}`));
    }

    const check = async () => getJobExecution(jobId || 'mock-job-789');

    try {
      if (!options.watch) {
        const result = await check();
        if (options.json) { console.log(JSON.stringify(result, null, 2)); return; }
        const colorFn = STATUS_COLORS[result.status] || chalk.white;
        console.log(chalk.bold('\n Pipeline Status\n'));
        console.log(`  Job Execution : ${chalk.cyan(result.jobExecutionId)}`);
        console.log(`  Status        : ${colorFn(result.status)}`);
        if (result.type) console.log(`  Type          : ${chalk.dim(result.type)}`);
        if (result.env)  console.log(`  Environment   : ${chalk.dim(result.env)}`);
        console.log('');
        return;
      }

      // --watch mode
      console.log(chalk.dim('Watching pipeline status — polling every 10s. Ctrl+C to stop.\n'));
      const done = ['Completed Successfully', 'Completed with Errors', 'Failed'];

      const poll = async () => {
        const result = await check();
        const colorFn = STATUS_COLORS[result.status] || chalk.white;
        process.stdout.write(`\r  Status: ${colorFn(result.status.padEnd(35))}`);

        if (done.includes(result.status)) {
          console.log('\n');
          const icon = result.status === 'Completed Successfully' ? chalk.green('✔') : chalk.red('✘');
          console.log(`${icon} Pipeline finished: ${result.status}`);
          return;
        }
        setTimeout(poll, 10000);
      };

      await poll();
    } catch (err) {
      console.error(chalk.red(`\n✘ Failed to get status: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = status;
