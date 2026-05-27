const { Command } = require('commander');
const list = require('./list');
const set = require('./set');
const show = require('./show');

const story = new Command('story');
story.description('Manage Copado user stories');

story.addCommand(list);
story.addCommand(set);
story.addCommand(show);

module.exports = story;
