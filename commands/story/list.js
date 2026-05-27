const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated } = require('../../services/authService');
const { getUserStories } = require('../../services/copadoApi');

const list = new Command('list');

list
  .description('List user stories assigned to me')
  .option('--pipeline <id>', 'Filter by pipeline ID')
  .option('--status <status>', 'Filter by status (e.g. "In Progress")')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    try {
      const stories = await getUserStories({
        status: options.status,
        pipeline: options.pipeline,
      });

      if (options.json) {
        console.log(JSON.stringify(stories, null, 2));
        return;
      }

      console.log(chalk.bold('\n User Stories\n'));
      stories.forEach((story) => {
        console.log(`  ${chalk.cyan(story.id)}  ${story.title}`);
        console.log(`         Status: ${chalk.yellow(story.status)}  Pipeline: ${chalk.dim(story.pipeline)}\n`);
      });
    } catch (err) {
      console.error(chalk.red(`✘ Failed to fetch stories: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = list;
