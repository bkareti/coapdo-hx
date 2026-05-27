const { Command } = require('commander');
const chalk = require('chalk');
const readline = require('readline');
const { isAuthenticated } = require('../services/authService');
const { askAgent, startDialogue, sendMessage } = require('../services/copadoApi');

const VALID_AGENTS = ['plan', 'build', 'test', 'release', 'operate'];

const ai = new Command('ai');
ai.description('Converse with Copado AI specialist agents');

// ─── copado-hx ai ask ─────────────────────────────────────────────────────────

ai
  .command('ask')
  .description('Send a one-shot prompt to a Copado AI agent')
  .requiredOption('--agent <name>', `Agent to use: ${VALID_AGENTS.join(' | ')}`)
  .argument('<prompt>', 'The prompt to send')
  .option('--json', 'Output as JSON')
  .action(async (prompt, options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    if (!VALID_AGENTS.includes(options.agent)) {
      console.error(chalk.red(`✘ Invalid agent "${options.agent}". Choose from: ${VALID_AGENTS.join(', ')}`));
      process.exit(1);
    }

    try {
      const result = await askAgent({ agent: options.agent, prompt });

      if (options.json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }

      console.log(chalk.bold(`\n ${chalk.cyan(options.agent.toUpperCase())} Agent\n`));
      console.log(result.response);
      console.log('');
    } catch (err) {
      console.error(chalk.red(`✘ Agent request failed: ${err.message}`));
      process.exit(1);
    }
  });

// ─── copado-hx ai chat ────────────────────────────────────────────────────────

ai
  .command('chat')
  .description('Open an interactive multi-turn chat session with a Copado AI agent')
  .requiredOption('--agent <name>', `Agent to use: ${VALID_AGENTS.join(' | ')}`)
  .option('--us <story-id>', 'Scope the session to a specific user story')
  .action(async (options) => {
    if (!isAuthenticated()) {
      console.error(chalk.red('✘ Not authenticated. Run: copado-hx auth login --token <token>'));
      process.exit(1);
    }

    if (!VALID_AGENTS.includes(options.agent)) {
      console.error(chalk.red(`✘ Invalid agent "${options.agent}". Choose from: ${VALID_AGENTS.join(', ')}`));
      process.exit(1);
    }

    try {
      const dialogue = await startDialogue(options.agent);

      console.log(chalk.bold(`\n Copado AI — ${chalk.cyan(options.agent.toUpperCase())} Agent`));
      if (options.us) console.log(chalk.dim(`  Scoped to user story: ${options.us}`));
      console.log(chalk.dim('  Type your message and press Enter. Type "exit" to quit.\n'));

      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

      const ask = () => {
        rl.question(chalk.green('You: '), async (input) => {
          const trimmed = input.trim();
          if (!trimmed || trimmed.toLowerCase() === 'exit') {
            console.log(chalk.dim('\n Session ended.'));
            rl.close();
            return;
          }

          try {
            const reply = await sendMessage({ dialogueId: dialogue.id, prompt: trimmed, agent: options.agent });
            console.log('');
            console.log(chalk.cyan(`${options.agent.toUpperCase()} Agent: `) + reply.content);
            console.log('');
          } catch (err) {
            console.error(chalk.red(`✘ ${err.message}`));
          }

          ask();
        });
      };

      ask();
    } catch (err) {
      console.error(chalk.red(`✘ Failed to start chat: ${err.message}`));
      process.exit(1);
    }
  });

module.exports = ai;
