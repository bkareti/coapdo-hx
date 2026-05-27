# copado-hx

A headless CLI for Copado — manage user stories, trigger commits and promotions, run CRT robotic tests, and chat with Copado AI agents, all from the terminal.

Built for **CopadoCON Bangalore 2026** — Track A hackathon submission.

---

## Prerequisites

- Node.js 18 or later
- npm

---

## Installation

```bash
git clone https://github.com/your-org/copado-hx.git
cd copado-hx
npm install
npm link          # installs `copado-hx` as a global command
```

After `npm link` you can run `copado-hx` from any directory.

---

## Configuration

All runtime configuration lives in `.copado-hx.json` in the project root (or whichever directory you run the CLI from). This file is **git-ignored** — never commit it.

### 1. Copy the example config

```bash
cp .copado-hx.json.example .copado-hx.json
```

### 2. Edit `.copado-hx.json`

| Field | Required | Description |
|---|---|---|
| `mode` | Yes | `"mock"` for offline demo, `"real"` for live Copado API |
| `instanceUrl` | Yes | Your Salesforce org URL, e.g. `https://myorg.my.salesforce.com` |
| `clientId` | OAuth only | Connected App consumer key |
| `clientSecret` | OAuth only | Connected App consumer secret |
| `crtProjectId` | CRT commands | Your Copado Robotic Testing project ID |
| `apiBaseUrl` | Optional | Override the default Copado REST base URL |

**Example for mock mode (no credentials needed):**

```json
{
  "mode": "mock",
  "instanceUrl": "https://your-org.my.salesforce.com"
}
```

**Example for live mode (token auth):**

```json
{
  "mode": "real",
  "instanceUrl": "https://your-org.my.salesforce.com"
}
```

---

## Authentication

Credentials (token + instance URL) are stored in `~/.copado-hx-credentials.json` in your home directory — **outside the repo**, so they are never accidentally committed.

### Token-based login (recommended for CI)

```bash
copado-hx auth login --token <your-api-token>
# optionally override the instance URL:
copado-hx auth login --token <token> --instance-url https://your-org.my.salesforce.com
```

### Browser OAuth login

Requires a Connected App configured in your Salesforce org with `http://localhost:7654/callback` as the callback URL.

```bash
copado-hx auth login \
  --client-id     <connected-app-consumer-key> \
  --client-secret <connected-app-consumer-secret>
```

A browser window opens for you to complete the Salesforce login. The resulting access token is stored automatically.

### Check auth status

```bash
copado-hx auth status
```

### Log out

```bash
copado-hx auth logout
```

---

## Commands

### `story` — Manage user stories

```bash
# List stories (optionally filter)
copado-hx story list
copado-hx story list --status "In Progress"
copado-hx story list --pipeline Pipeline-1
copado-hx story list --json

# Set the active working story (like git checkout)
copado-hx story set --id US-001

# Show the current working story
copado-hx story show
copado-hx story show --json
```

### `commit` — Commit metadata changes

```bash
copado-hx commit
copado-hx commit --message "feat: add lead scoring apex class"
copado-hx commit --us US-002          # override active story
```

### `promote` — Promote to an environment

```bash
copado-hx promote --env UAT
copado-hx promote --env UAT --validate          # validation only, no deploy
copado-hx promote --env PROD --us US-001
```

### `test` — CRT robotic test executions

```bash
copado-hx test list                             # list available test jobs
copado-hx test run --job JOB-001               # trigger a test run
copado-hx test status --execution EXEC-001     # check execution status
copado-hx test results --execution EXEC-001    # view test results
```

### `status` — Pipeline / job status

```bash
copado-hx status                                # status for current story
copado-hx status --job <job-execution-id>
copado-hx status --job <id> --watch            # poll every 10 s until done
```

### `ai` — Copado AI specialist agents

Available agents: `plan` | `build` | `test` | `release` | `operate`

```bash
# One-shot prompt
copado-hx ai ask --agent plan "Break down US-001 into subtasks"
copado-hx ai ask --agent build "Generate Apex class for lead scoring"

# Interactive multi-turn chat
copado-hx ai chat --agent release
copado-hx ai chat --agent operate --us US-001
```

---

## Mock vs Real mode

Set `"mode": "mock"` in `.copado-hx.json` to run entirely offline using built-in fixture data — no Copado org or token required. Useful for demos and development.

Set `"mode": "real"` to call the live Copado REST APIs. You must be authenticated (`copado-hx auth login`) before running any command in real mode.

---

## Debug

Set the `DEBUG` environment variable to print the resolved API base URL:

```bash
DEBUG=1 copado-hx story list
```

---

## Security notes

- `.copado-hx.json` is in `.gitignore` — **do not remove it from `.gitignore`**
- Your API token is stored in `~/.copado-hx-credentials.json` (mode `0600`) in your home directory and never touches the repo
- Never pass tokens as positional arguments in shared shell history — use `--token` flag or pipe from a secrets manager
- The `--client-secret` flag is intentionally omitted from OAuth status displays
