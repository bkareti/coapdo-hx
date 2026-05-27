#!/usr/bin/env node

const { program } = require('commander');
const auth    = require('../commands/auth');
const story   = require('../commands/story/index');
const commit  = require('../commands/commit');
const promote = require('../commands/promote');
const test    = require('../commands/test/index');
const ai      = require('../commands/ai');
const status  = require('../commands/status');

program
  .name('copado-hx')
  .description('Headless Copado CLI')
  .version('1.0.0');

program.addCommand(auth);
program.addCommand(story);
program.addCommand(commit);
program.addCommand(promote);
program.addCommand(test);
program.addCommand(ai);
program.addCommand(status);

program.parse();
