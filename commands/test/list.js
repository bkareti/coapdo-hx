const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated } = require('../../services/authService');
const { getTestJobs } = require('../../services/copadoApi');

const list = new Command('list');

list
  .description('List available CRT test suites and jobs')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    try {
      const jobs = await getTestJobs();

      if (options.json) {
        console.log(JSON.stringify(jobs, null, 2));
        return;
      }

      console.log(chalk.bold('\n Test Jobs\n'));
      jobs.forEach((job) => {
        console.log(`  ${chalk.cyan(job.jobId)}  ${job.name}`);
        console.log(`         Type: ${chalk.yellow(job.type)}  Project: ${chalk.dim(job.projectId)}\n`);
      });
    } catch (err) {
      console.error(chalk.red(`✘ Failed to fetch test jobs: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = list;
