const axios = require('axios');
const { isMockMode, getConfig } = require('../config/index');
const { loadCredentials } = require('./authService');

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK = {
  stories: [
    { id: 'US-001', title: 'Add lead scoring logic', status: 'In Progress', pipeline: 'Pipeline-1' },
    { id: 'US-002', title: 'Fix opportunity page layout', status: 'Draft', pipeline: 'Pipeline-1' },
  ],
  testJobs: [
    { jobId: 'JOB-001', name: 'Lead Scoring Smoke Tests', projectId: 'PROJ-1', type: 'Functional' },
    { jobId: 'JOB-002', name: 'Opportunity Page Regression', projectId: 'PROJ-1', type: 'Regression' },
  ],
  executions: {
    'EXEC-001': { executionId: 'EXEC-001', jobId: 'JOB-001', status: 'Succeeded', duration: '2m 14s' },
    'EXEC-002': { executionId: 'EXEC-002', jobId: 'JOB-002', status: 'In Progress', duration: null },
  },
  testResults: {
    'EXEC-001': {
      total: 5, passed: 5, failed: 0, skipped: 0,
      tests: [
        { name: 'LeadScoring_HighValue_Pass', status: 'Passed', duration: '0.4s' },
        { name: 'LeadScoring_LowValue_Pass', status: 'Passed', duration: '0.3s' },
        { name: 'LeadScoring_NullInput_Pass', status: 'Passed', duration: '0.2s' },
        { name: 'LeadScoring_BulkInsert_Pass', status: 'Passed', duration: '0.8s' },
        { name: 'LeadScoring_Threshold_Pass', status: 'Passed', duration: '0.5s' },
      ],
    },
  },
  jobExecutions: {
    'mock-job-789': { jobExecutionId: 'mock-job-789', status: 'Completed Successfully', type: 'Promotion', env: 'UAT' },
  },
  aiResponses: {
    plan: 'Based on US-001, I recommend breaking this into 3 subtasks: (1) Create LeadScoring Apex class, (2) Add trigger on Lead object, (3) Write test coverage. No metadata conflicts detected with existing pipeline components.',
    build: 'Here is an Apex class for lead scoring:\n\npublic class LeadScoring {\n  public static Integer score(Lead l) {\n    Integer score = 0;\n    if (l.AnnualRevenue > 100000) score += 30;\n    if (l.NumberOfEmployees > 50) score += 20;\n    if (l.Industry == \'Technology\') score += 25;\n    return score;\n  }\n}',
    test: 'Generated CRT QWord test script for LeadScoring class:\n\n@test LeadScoring_HighValue\nGIVEN a Lead with AnnualRevenue > 100000\nWHEN LeadScoring.score() is called\nTHEN score should be >= 30',
    release: 'Deployment status for US-001: Validation passed on UAT. No blockers detected. Ready for PROD promotion. Estimated deployment window: 15 minutes.',
    operate: 'Change Management Plan — Spring 2026 Release:\n1. Pre-deployment: Notify stakeholders by 09:00\n2. Deployment window: 14:00–16:00\n3. Rollback criteria: >5% error rate increase\n4. Post-deployment: Smoke test suite JOB-001',
  },
};

// ─── HTTP Client ──────────────────────────────────────────────────────────────

function getHttpClient() {
  const creds = loadCredentials();
  const config = getConfig();
  const baseURL = config.apiBaseUrl || `${(creds?.instanceUrl || config.instanceUrl).replace(/\/$/, '')}/services/apexrest/copado/v1`;
  if (process.env.DEBUG) console.log(`[debug] baseURL: ${baseURL}`);
  return axios.create({
    baseURL,
    headers: {
      Authorization: `Bearer ${creds?.token}`,
      'Content-Type': 'application/json',
    },
  });
}

function getCrtClient() {
  const creds = loadCredentials();
  return axios.create({
    baseURL: creds?.crtBaseUrl || 'https://pace.copado.com',
    headers: { Authorization: `Bearer ${creds?.crtToken || creds?.token}` },
  });
}

function getAiClient() {
  const creds = loadCredentials();
  return axios.create({
    baseURL: 'https://copadogpt-api.robotic.copado.com',
    headers: { 'X-Authorization': creds?.aiToken || creds?.token },
  });
}

// ─── CI/CD API Functions ──────────────────────────────────────────────────────

async function getUserStories(filters = {}) {
  if (isMockMode()) {
    let results = MOCK.stories;
    if (filters.status) results = results.filter(s => s.status === filters.status);
    if (filters.pipeline) results = results.filter(s => s.pipeline === filters.pipeline);
    return results;
  }
  const client = getHttpClient();
  const { data } = await client.get('/user-stories', { params: filters });
  return data;
}

async function getUserStory(id) {
  if (isMockMode()) return MOCK.stories.find(s => s.id === id) || null;
  const client = getHttpClient();
  const { data } = await client.get(`/user-stories/${id}`);
  return data;
}

async function commitChanges({ storyId, message }) {
  if (isMockMode()) {
    return {
      commitId: 'mock-commit-abc123',
      status: 'Completed Successfully',
      filesCommitted: ['force-app/main/default/classes/LeadScoring.cls'],
      storyId,
      message,
    };
  }
  const client = getHttpClient();
  const { data } = await client.post('/actions/commit', { userStoryId: storyId, message });
  return data;
}

async function promoteStory({ storyId, env, validateOnly }) {
  if (isMockMode()) {
    return {
      promotionId: 'mock-promotion-xyz456',
      jobExecutionId: 'mock-job-789',
      status: 'In Progress',
      storyId,
      env,
      validateOnly: !!validateOnly,
    };
  }
  const client = getHttpClient();
  const endpoint = validateOnly ? '/actions/validate' : '/actions/promote';
  const { data } = await client.post(endpoint, { userStoryId: storyId, environment: env });
  return data;
}

async function getJobExecution(jobExecutionId) {
  if (isMockMode()) return MOCK.jobExecutions[jobExecutionId] || { jobExecutionId, status: 'In Progress' };
  const client = getHttpClient();
  const { data } = await client.get(`/job-executions/${jobExecutionId}`);
  return data;
}

// ─── CRT API Functions ────────────────────────────────────────────────────────

async function getTestJobs() {
  if (isMockMode()) return MOCK.testJobs;
  const client = getCrtClient();
  const { data } = await client.get(`/pace/v4/projects/${getConfig().crtProjectId}/jobs`);
  return data;
}

async function runTestJob(jobId) {
  if (isMockMode()) {
    return {
      executionId: 'EXEC-NEW-001',
      jobId,
      status: 'In Progress',
      projectId: 'PROJ-1',
    };
  }
  const client = getCrtClient();
  const config = getConfig();
  const { data } = await client.post(`/pace/v4/projects/${config.crtProjectId}/jobs/${jobId}/builds`);
  return data;
}

async function getTestExecution(executionId) {
  if (isMockMode()) return MOCK.executions[executionId] || { executionId, status: 'In Progress' };
  const client = getCrtClient();
  const config = getConfig();
  const { data } = await client.get(`/pace/v4/projects/${config.crtProjectId}/jobs/_/builds/${executionId}`);
  return data;
}

async function getTestResults(executionId) {
  if (isMockMode()) {
    return MOCK.testResults[executionId] || { total: 0, passed: 0, failed: 0, skipped: 0, tests: [] };
  }
  const client = getCrtClient();
  const config = getConfig();
  const { data } = await client.get(`/pace/v4/projects/${config.crtProjectId}/jobs/_/builds/${executionId}/results`);
  return data;
}

// ─── AI API Functions ─────────────────────────────────────────────────────────

async function askAgent({ agent, prompt }) {
  if (isMockMode()) {
    const response = MOCK.aiResponses[agent] || `Mock response from the ${agent} agent for: "${prompt}"`;
    return { agent, response };
  }
  const client = getAiClient();
  const { data: dialogue } = await client.post('/dialogues', { agentId: agent });
  const { data } = await client.post(`/dialogues/${dialogue.id}/messages`, { content: prompt });
  return { agent, response: data.content };
}

async function startDialogue(agent) {
  if (isMockMode()) return { id: `mock-dialogue-${agent}`, agent };
  const client = getAiClient();
  const { data } = await client.post('/dialogues', { agentId: agent });
  return data;
}

async function sendMessage({ dialogueId, prompt, agent }) {
  if (isMockMode()) {
    const response = MOCK.aiResponses[agent] || `Mock response from the ${agent} agent.`;
    return { content: response };
  }
  const client = getAiClient();
  const { data } = await client.post(`/dialogues/${dialogueId}/messages`, { content: prompt });
  return data;
}

module.exports = {
  getUserStories, getUserStory, commitChanges, promoteStory, getJobExecution,
  getTestJobs, runTestJob, getTestExecution, getTestResults,
  askAgent, startDialogue, sendMessage,
};
