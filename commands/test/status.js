const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated } = require('../../services/authService');
const { getTestExecution } = require('../../services/copadoApi');

const STATUS_COLORS = {
  'Succeeded': chalk.green,
  'Failed': chalk.red,
  'In Progress': chalk.yellow,
};

const status = new Command('status');

status
  .description('Poll CRT test execution status')
  .requiredOption('--execution <exec-id>', 'Test execution ID to check')
  .option('--watch', 'Keep polling every 10 seconds until complete')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    const check = async () => {
      const result = await getTestExecution(options.execution);
      return result;
    };

    try {
      if (!options.watch) {
        const result = await check();
        if (options.json) { console.log(JSON.stringify(result, null, 2)); return; }
        const colorFn = STATUS_COLORS[result.status] || chalk.white;
        console.log(`\n  Execution : ${chalk.cyan(result.executionId)}`);
        console.log(`  Status    : ${colorFn(result.status)}`);
        if (result.duration) console.log(`  Duration  : ${chalk.dim(result.duration)}`);
        console.log('');
        return;
      }

      // --watch mode: poll every 10 seconds
      console.log(chalk.dim(`Watching execution ${options.execution} — polling every 10s. Ctrl+C to stop.\n`));
      const done = ['Succeeded', 'Failed', 'Completed Successfully', 'Completed with Errors'];

      const poll = async () => {
        const result = await check();
        const colorFn = STATUS_COLORS[result.status] || chalk.white;
        process.stdout.write(`\r  Status: ${colorFn(result.status.padEnd(30))}`);

        if (done.includes(result.status)) {
          console.log('\n');
          console.log(chalk.green(`✔ Execution complete: ${result.status}`));
          if (result.status === 'Succeeded') {
            console.log(chalk.dim(`  Fetch results with: copado-hx test results --execution ${options.execution}`));
          }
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
