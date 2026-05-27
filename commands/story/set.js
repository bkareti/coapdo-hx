const { Command } = require('commander');
const chalk = require('chalk');
const { isAuthenticated, saveContext } = require('../../services/authService');
const { getUserStory } = require('../../services/copadoApi');

const set = new Command('set');

set
  .description('Set the working user story context (like git checkout)')
  .requiredOption('--id <story-id>', 'User story ID to set as active')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    try {
      const story = await getUserStory(options.id);

      if (!story) {
        console.error(chalk.red(`✘ User story "${options.id}" not found.`));
        process.exit(1);
      }

      saveContext(story.id);

      if (options.json) {
        console.log(JSON.stringify({ currentStory: story.id, title: story.title }, null, 2));
        return;
      }

      console.log(chalk.green(`✔ Working context set to ${chalk.bold(story.id)}`));
      console.log(chalk.dim(`  ${story.title}`));
      console.log(chalk.dim(`  Status: ${story.status}  Pipeline: ${story.pipeline}`));
    } catch (err) {
      console.error(chalk.red(`✘ Failed to set story: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = set;
