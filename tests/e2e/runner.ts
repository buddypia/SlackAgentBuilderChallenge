import { MockSlackServer } from './mocks/slack-server';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import { after } from 'node:test';

export let slackServer: MockSlackServer;
export let agentProcess: ChildProcess;

async function main() {
  console.log('Starting Mock Slack Server...');
  slackServer = new MockSlackServer(3002);
  await slackServer.start();
  console.log(`Mock Slack Server is running on port 3002`);

  const agentPath = process.env.AGENT_PATH || path.resolve(__dirname, '../../src/index.ts');
  const mcpPath = path.resolve(__dirname, 'mocks/mcp-server.js');
  const wikiCliPath = path.resolve(__dirname, 'mocks/wiki-cli.js');

  console.log(`Spawning Agent Process under test from: ${agentPath}`);
  
  const args = agentPath.endsWith('.ts') ? ['--import', 'tsx', agentPath] : [agentPath];
  
  agentProcess = spawn('node', args, {
    env: {
      ...process.env,
      SLACK_API_URL: 'http://localhost:3002/api/',
      SLACK_BOT_TOKEN: 'xoxb-mock-token-xyz',
      SLACK_APP_TOKEN: 'xapp-mock-token-xyz',
      CHIEBUKURO_MCP_PATH: mcpPath,
      WIKI_CLI_PATH: wikiCliPath,
      PORT: '3005'
    }
  });

  agentProcess.stdout?.on('data', (data) => {
    const str = data.toString().trim();
    if (str) {
      console.log(`[Agent] ${str}`);
    }
  });

  agentProcess.stderr?.on('data', (data) => {
    const str = data.toString().trim();
    if (str) {
      console.error(`[Agent ERR] ${str}`);
    }
  });

  // Wait for the agent to establish Socket Mode connection
  await new Promise(resolve => setTimeout(resolve, 2000));
  console.log('Agent process is ready. Launching tests...');

  // Dynamically import cases
  await import('./cases/tier1');
  await import('./cases/tier2');
  await import('./cases/tier3');
  await import('./cases/tier4');
  await import('./cases/tier5_mcp_wiki');
  await import('./cases/tier5_slack');
}

after(async () => {
  console.log('Tearing down E2E test environments...');
  if (agentProcess) {
    agentProcess.kill('SIGTERM');
  }
  if (slackServer) {
    await slackServer.stop();
  }
  console.log('Cleanup completed successfully.');
});

main().catch((err) => {
  console.error('E2E Runner startup failed:', err);
  process.exit(1);
});
