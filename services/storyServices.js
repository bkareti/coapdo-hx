const stories = require('./mock/mockStories.json');

async function listStories() {
    return stories;
}

module.exports = {
    listStories
};