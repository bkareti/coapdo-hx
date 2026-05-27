const chalk = require('chalk');
const storyService = require('../../services/storyService');

async function listStories() {

    const stories = await storyService.listStories();

    console.log(chalk.green('\nUser Stories:\n'));

    stories.forEach(story => {
        console.log(
            `${story.id} | ${story.title} | ${story.status}`
        );
    });
}

module.exports = listStories;