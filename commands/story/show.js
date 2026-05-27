const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated, loadContext } = require('../../services/authService');
const { getUserStory } = require('../../services/copadoApi');

const show = new Command('show');

show
  .description('Show current working user story details')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    const storyId = loadContext();
    if (!storyId) {
      console.error(chalk.yellow('✘ No working story set. Run: copado-hx story set --id <id>'));
      process.exit(1);
    }

    try {
      const story = await getUserStory(storyId);

      if (!story) {
        console.error(chalk.red(`✘ Story "${storyId}" not found.`));
        process.exit(1);
      }

      if (options.json) {
        console.log(JSON.stringify(story, null, 2));
        return;
      }

      console.log(chalk.bold(`\n Story: ${chalk.cyan(story.id)}\n`));
      console.log(`  Title    : ${story.title}`);
      console.log(`  Status   : ${chalk.yellow(story.status)}`);
      console.log(`  Pipeline : ${chalk.dim(story.pipeline)}`);
      console.log('');
    } catch (err) {
      console.error(chalk.red(`✘ Failed to fetch story: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = show;
