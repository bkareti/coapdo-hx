const { Command } = require('commander');
const list = require('./list');
const run = require('./run');
const status = require('./status');
const results = require('./results');

const test = new Command('test');
test.description('Manage CRT robotic test executions');

test.addCommand(list);
test.addCommand(run);
test.addCommand(status);
test.addCommand(results);

module.exports = test;
