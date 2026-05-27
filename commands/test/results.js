const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated } = require('../../services/authService');
const { getTestResults } = require('../../services/copadoApi');

const results = new Command('results');

results
  .description('Retrieve CRT test execution results')
  .requiredOption('--execution <exec-id>', 'Test execution ID')
  .option('--format <format>', 'Output format: table, json (default: table)', 'table')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    try {
      const data = await getTestResults(options.execution);

      if (options.format === 'json') {
        console.log(JSON.stringify(data, null, 2));
        return;
      }

      // Summary line
      const summaryColor = data.failed > 0 ? chalk.red : chalk.green;
      console.log(chalk.bold(`\n Test Results — Execution ${chalk.cyan(options.execution)}\n`));
      console.log(summaryColor(`  ${data.passed}/${data.total} passed  |  ${data.failed} failed  |  ${data.skipped} skipped\n`));

      // Per-test rows
      data.tests.forEach((t) => {
        const icon = t.status === 'Passed' ? chalk.green('✔') : chalk.red('✘');
        console.log(`  ${icon}  ${t.name.padEnd(45)} ${chalk.dim(t.duration)}`);
      });

      console.log('');
      if (data.failed > 0) {
        console.log(chalk.red('  Tests failed. Do not proceed to deployment.'));
        process.exit(1);
      } else {
        console.log(chalk.green('  All tests passed.'));
      }
    } catch (err) {
      console.error(chalk.red(`✘ Failed to get results: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = results;
