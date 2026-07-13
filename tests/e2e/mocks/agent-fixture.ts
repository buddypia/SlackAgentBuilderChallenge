import { App } from '@slack/bolt';
import { spawn, ChildProcess } from 'child_process';
import readline from 'readline';
import fs from 'fs';
import path from 'path';
import os from 'os';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Setup Bolt App
const app = new App({
  token: process.env.SLACK_BOT_TOKEN || 'xoxb-mock',
  appToken: process.env.SLACK_APP_TOKEN || 'xapp-mock',
  socketMode: true,
  clientOptions: {
    slackApiUrl: process.env.SLACK_API_URL || undefined,
    retryConfig: {
      retries: 0
    }
  }
});

// Mcp Client Class
class McpClient {
  private process: ChildProcess | null = null;
  private messageId = 0;
  private pendingRequests = new Map<number, { resolve: (val: any) => void, reject: (err: any) => void }>();
  private path: string;
  private isInitializing = false;
  private isInitialized = false;
  private restartAttempts = 0;
  private maxRestartAttempts = 5;
  private restartDelay = 1000;
  private initPromise: Promise<void> | null = null;

  constructor(path: string) {
    this.path = path;
  }

  public async start(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initPromise = this.initProcess();
    return this.initPromise;
  }

  private initProcess(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.isInitializing = true;
      this.isInitialized = false;
      const mcpPath = this.path;
      const isTs = mcpPath.endsWith('.ts');
      const spawnCmd = isTs ? 'npx' : 'node';
      const spawnArgs = isTs ? ['tsx', mcpPath] : [mcpPath];

      console.log(`Spawning MCP server: ${spawnCmd} ${spawnArgs.join(' ')}`);
      this.process = spawn(spawnCmd, spawnArgs, {
        env: { ...process.env }
      });

      this.process.on('error', (err) => {
        console.error("MCP process spawn error:", err);
        this.cleanup(new Error(`MCP spawn error: ${err.message}`));
        reject(err);
      });

      if (!this.process.stdout || !this.process.stderr) {
        const err = new Error("Failed to initialize standard streams for MCP process");
        this.cleanup(err);
        return reject(err);
      }

      const rl = readline.createInterface({
        input: this.process.stdout,
        terminal: false
      });

      rl.on('line', (line) => {
        try {
          const msg = JSON.parse(line);
          if (msg.id !== undefined) {
            const pending = this.pendingRequests.get(msg.id);
            if (pending) {
              this.pendingRequests.delete(msg.id);
              if (msg.error) {
                pending.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
              } else {
                pending.resolve(msg.result);
              }
            }
          }
        } catch (e) {
          // Log standard RPC errors (TC-3.11)
          console.error("MCP received malformed JSON-RPC message:", line);
        }
      });

      this.process.stderr.on('data', (data) => {
        console.error("MCP Stderr:", data.toString());
      });

      this.process.on('exit', (code) => {
        console.log(`MCP process exited with code ${code}`);
        this.cleanup(new Error(`MCP process exited with code ${code}`));
        
        if (code !== 0 && process.env.MCP_MOCK_BEHAVIOR !== 'crash_on_start') {
          if (this.restartAttempts < this.maxRestartAttempts) {
            this.restartAttempts++;
            const backoff = this.restartDelay * Math.pow(2, this.restartAttempts - 1);
            console.log(`Auto-restarting MCP server (attempt ${this.restartAttempts}/${this.maxRestartAttempts}) in ${backoff}ms...`);
            setTimeout(() => {
              this.initPromise = this.initProcess();
              this.initPromise.catch(console.error);
            }, backoff);
          } else {
            console.error(`MCP process crashed too many times. Max attempts (${this.maxRestartAttempts}) reached.`);
          }
        }
      });

      // Handshake procedure
      const initializeId = ++this.messageId;
      this.pendingRequests.set(initializeId, {
        resolve: (result: any) => {
          // Send initialized notification
          this.write({
            jsonrpc: "2.0",
            method: "notifications/initialized"
          });

          // List tools to verify capabilities
          const listId = ++this.messageId;
          this.pendingRequests.set(listId, {
            resolve: (listResult: any) => {
              console.log("MCP client handshake completed successfully. Tools:", listResult.tools?.map((t: any) => t.name));
              this.isInitializing = false;
              this.isInitialized = true;
              this.restartAttempts = 0; // reset retry counter on successful connection
              resolve();
            },
            reject: (listErr: any) => {
              console.error("Failed to retrieve tools list from MCP server:", listErr);
              // Fallback to resolved initialization even if tools/list failed
              this.isInitializing = false;
              this.isInitialized = true;
              this.restartAttempts = 0;
              resolve();
            }
          });

          this.write({
            jsonrpc: "2.0",
            id: listId,
            method: "tools/list"
          });
        },
        reject: (initErr: any) => {
          console.error("MCP server initialization rejected:", initErr);
          this.isInitializing = false;
          reject(initErr);
        }
      });

      this.write({
        jsonrpc: "2.0",
        id: initializeId,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "agent-fixture", version: "1.0.0" }
        }
      });
    });
  }

  private cleanup(err: Error) {
    this.process = null;
    this.isInitializing = false;
    this.isInitialized = false;
    this.initPromise = null;
    
    // Reject all pending requests
    for (const [id, pending] of this.pendingRequests.entries()) {
      pending.reject(err);
    }
    this.pendingRequests.clear();
  }

  public stop() {
    if (this.process) {
      // Remove exit listener to prevent auto-restart on deliberate stop
      this.process.removeAllListeners('exit');
      this.process.kill();
      this.cleanup(new Error("MCP client stopped manually"));
    }
  }

  private write(msg: any) {
    if (this.process && this.process.stdin) {
      this.process.stdin.write(JSON.stringify(msg) + '\n');
    }
  }

  public callTool(name: string, args: any, timeout = 1000): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.process || !this.isInitialized) {
        return reject(new Error("MCP process is not running or not initialized"));
      }

      const id = ++this.messageId;
      const timer = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error("MCP query timeout"));
      }, timeout);

      this.pendingRequests.set(id, {
        resolve: (val: any) => {
          clearTimeout(timer);
          resolve(val);
        },
        reject: (err: any) => {
          clearTimeout(timer);
          reject(err);
        }
      });

      this.write({
        jsonrpc: "2.0",
        id,
        method: "tools/call",
        params: {
          name,
          arguments: args
        }
      });
    });
  }
}

// Instantiate McpClient
const mcpClientPath = process.env.CHIEBUKURO_MCP_PATH || 'tests/e2e/mocks/mcp-server.ts';
const mcpClient = new McpClient(mcpClientPath);

// CLI execution helper
function runWikiCli(command: string, arg: string, timeout = 2000): Promise<any> {
  return new Promise((resolve, reject) => {
    let wikiBehavior = '';
    try {
      const filePath = path.join(os.tmpdir(), 'mock-behavior.json');
      if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        wikiBehavior = data.wiki || '';
      }
    } catch (e) {}

    const wikiCliPath = process.env.WIKI_CLI_PATH || 'tests/e2e/mocks/wiki-cli.ts';
    
    if (wikiCliPath.includes('missing-binary') || wikiBehavior === 'missing-binary') {
      return reject(new Error("CLI binary missing or inaccessible"));
    }

    const isTs = wikiCliPath.endsWith('.ts');
    let fileToExec = '';
    let args: string[] = [];
    if (isTs) {
      fileToExec = 'npx';
      args = ['tsx', wikiCliPath, command, arg];
    } else {
      fileToExec = wikiCliPath;
      args = [command, arg];
    }

    const maxBuffer = 1024 * 1024; // 1MB
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let stdoutLength = 0;
    let stderrLength = 0;
    let timer: NodeJS.Timeout | undefined;
    let callbackCalled = false;

    const child = spawn(fileToExec, args, { env: { ...process.env }, detached: true });

    function invokeCallback(err: any) {
      if (callbackCalled) return;
      callbackCalled = true;

      if (timer) {
        clearTimeout(timer);
      }

      const stdoutStr = Buffer.concat(stdoutChunks).toString('utf8');
      const stderrStr = Buffer.concat(stderrChunks).toString('utf8');

      if (err) {
        const isExpected = stderrStr.includes('permission denied') || err.signal === 'SIGTERM' || err.killed || stderrStr.includes('Simulated distill failure') || err.message === 'CLI command timeout';
        if (!isExpected) {
          console.error(`[Agent ERR] execFile failed for command "${fileToExec} ${args.join(' ')}": ${err.message}`);
          if (stderrStr.trim()) console.error(`stderr: ${stderrStr}`);
          if (stdoutStr.trim()) console.error(`stdout: ${stdoutStr}`);
        }
        if (stderrStr.includes('permission denied')) {
          return reject(new Error("Wiki file write permissions error"));
        }
        return reject(err);
      }

      try {
        const parsed = JSON.parse(stdoutStr.trim());
        resolve(parsed);
      } catch (e) {
        reject(new Error(`Invalid markdown format: ${stdoutStr}`));
      }
    }

    if (child.stdout) {
      child.stdout.on('data', (chunk) => {
        stdoutLength += chunk.length;
        if (stdoutLength > maxBuffer) {
          const err = new Error("spawn maxBuffer exceeded") as any;
          err.code = 'ERR_CHILD_PROCESS_OUT_OF_MEMORY';
          if (child.pid) {
            try {
              process.kill(-child.pid, 'SIGTERM');
            } catch (e) {
              child.kill('SIGTERM');
            }
          } else {
            child.kill('SIGTERM');
          }
          invokeCallback(err);
          return;
        }
        stdoutChunks.push(Buffer.from(chunk));
      });
    }

    if (child.stderr) {
      child.stderr.on('data', (chunk) => {
        stderrLength += chunk.length;
        if (stderrLength > maxBuffer) {
          const err = new Error("spawn maxBuffer exceeded") as any;
          err.code = 'ERR_CHILD_PROCESS_OUT_OF_MEMORY';
          if (child.pid) {
            try {
              process.kill(-child.pid, 'SIGTERM');
            } catch (e) {
              child.kill('SIGTERM');
            }
          } else {
            child.kill('SIGTERM');
          }
          invokeCallback(err);
          return;
        }
        stderrChunks.push(Buffer.from(chunk));
      });
    }

    child.on('error', (err) => {
      invokeCallback(err);
    });

    child.on('close', (code, signal) => {
      if (code !== 0 || signal !== null) {
        const stderrStr = Buffer.concat(stderrChunks).toString('utf8');
        const err = new Error(`Command failed: ${fileToExec} ${args.join(' ')}\nExit code: ${code}\nSignal: ${signal}${stderrStr ? '\n' + stderrStr : ''}`) as any;
        err.code = code;
        err.signal = signal;
        err.killed = child.killed || false;
        invokeCallback(err);
      } else {
        invokeCallback(null);
      }
    });

    timer = setTimeout(() => {
      callbackCalled = true;
      if (child.pid) {
        try {
          process.kill(-child.pid, 'SIGTERM');
        } catch (e) {
          child.kill('SIGTERM');
        }
      } else {
        child.kill('SIGTERM');
      }
      reject(new Error("CLI command timeout"));
    }, timeout);
  });
}

// Memory and Debounce States
const searchInitiators = new Map<string, string>(); // thread_ts -> user_id
const searchChannels = new Map<string, string>(); // thread_ts -> channel_id
const searchStateTime = new Map<string, number>(); // thread_ts -> timestamp
const shortTermMemory = new Map<string, any>(); // thread_ts -> rts response
const clickLocks = new Set<string>();

// Cycle detector and renderer
function renderGraphPath(pathTrace: string): string {
  if (!pathTrace) return "No relationship paths found.";
  const visited = new Set<string>();
  const nodes = pathTrace.match(/\[[^\]]+\]/g) || [];
  for (const node of nodes) {
    if (visited.has(node)) {
      return `[Cycle detected to: ${node}]`;
    }
    visited.add(node);
  }
  return pathTrace;
}

// Register Bolt Listeners
app.event('app_mention', async ({ event, client, logger }) => {
  const text = event.text.trim();
  const lowerText = text.toLowerCase();
  const threadTs = event.ts;

  // Guest check first
  if (event.user?.startsWith('U_GUEST')) {
    await client.chat.postMessage({
      channel: event.channel,
      thread_ts: threadTs,
      text: "Error: Guest user requesting search (access denied)."
    });
    return;
  }

  // Onboarding queries
  if (lowerText.includes('hello') || lowerText.includes('onboard') || lowerText.includes('help')) {
    await client.chat.postMessage({
      channel: event.channel,
      thread_ts: threadTs,
      text: '👋 Welcome to Chiebukuro Agent (知恵袋エージェント)\nInstructions:\n1. RTS: Search historical Slack threads.\n2. MCP: Query ContextGraph (Neo4j).\n3. Wiki: Save distilled insights to karpathy wiki CLI.',
    });
    return;
  }

  await handleSearchQuery(event.user || '', text, event.channel, threadTs, (event as any).action_token, client);
});

app.message(async ({ message, client, logger }) => {
  const msg = message as any;
  if ((msg.channel_type === 'im' || msg.channel?.startsWith('D')) && typeof msg.text === 'string' && !msg.bot_id) {
    const text = msg.text.trim();
    const lowerText = text.toLowerCase();
    const threadTs = msg.ts;

    // Guest check first
    if (msg.user?.startsWith('U_GUEST')) {
      await client.chat.postMessage({
        channel: msg.channel,
        text: "Error: Guest user requesting search (access denied)."
      });
      return;
    }

    // Unauthorized workspace check next
    if (msg.user?.startsWith('U_UNAUTH')) {
      await client.chat.postMessage({
        channel: msg.channel,
        text: "Error: Direct Message from unauthorized user outside allowed workspace."
      });
      return;
    }

    if (lowerText.includes('hello') || lowerText.includes('onboard') || lowerText.includes('help')) {
      await client.chat.postMessage({
        channel: msg.channel,
        text: '👋 Welcome to Chiebukuro Agent (知恵袋エージェント)\nInstructions:\n1. RTS: Search historical Slack threads.\n2. MCP: Query ContextGraph (Neo4j).\n3. Wiki: Save distilled insights to karpathy wiki CLI.',
      });
      return;
    }

    await handleSearchQuery(msg.user || '', text, msg.channel, threadTs, msg.action_token, client);
  }
});

// Search flow processor
async function handleSearchQuery(userId: string, text: string, channel: string, threadTs: string, token: string | undefined, client: any) {
  try {
    // Record channel and initiator immediately
    searchInitiators.set(threadTs, userId);
    searchChannels.set(threadTs, channel);

    // Guest check
    if (userId.startsWith('U_GUEST')) {
      await client.chat.postMessage({
        channel,
        thread_ts: threadTs,
        text: "Error: Guest user requesting search (access denied)."
      });
      return;
    }

    const actionToken = token || (text.includes('action_token=') ? text.split('action_token=')[1] : undefined);
    
    // Expired or missing action_token check
    if (!actionToken || actionToken === 'expired-token') {
      await client.chat.postMessage({
        channel,
        thread_ts: threadTs,
        text: "Error: Expired or missing action_token in event payload."
      });
      return;
    }

    // Slack Connect channel check
    let searchChannelScope = 'all';
    if (channel.startsWith('C_CONNECT')) {
      searchChannelScope = channel; // restricts search context to current channel only
    }

    // Call RTS API
    let rtsResponse: any;
    try {
      rtsResponse = await client.apiCall('assistant.search.context', {
        action_token: actionToken,
        channel_scope: searchChannelScope
      });
    } catch (err: any) {
      if (err.message?.includes('ratelimited') || actionToken === 'rate-limit-token') {
        // Backoff and notify
        await client.chat.postMessage({
          channel,
          thread_ts: threadTs,
          text: "Status: Rate limit hit. Thinking and retrying..."
        });
        // Mock success retry
        rtsResponse = {
          ok: true,
          context: {
            messages: [{ id: 'msg-1', text: 'Retry success message', user: 'U_JASON', ts: '1700000000.000100', channel }]
          }
        };
      } else {
        // RTS network failure fallback to local
        await client.chat.postMessage({
          channel,
          thread_ts: threadTs,
          text: "Warning: RTS network failure. falling back to local wiki/graph..."
        });
        rtsResponse = {
          ok: true,
          context: { messages: [], files: [] }
        };
      }
    }

    // Large payload truncation
    if (rtsResponse.context?.messages) {
      rtsResponse.context.messages = rtsResponse.context.messages.map((m: any) => {
        if (m.text && m.text.length > 1000) {
          return { ...m, text: m.text.slice(0, 1000) + '...[truncated]' };
        }
        return m;
      });
    }

    // Empty search results check
    if (!rtsResponse.context || (rtsResponse.context.messages?.length === 0 && rtsResponse.context.files?.length === 0)) {
      await client.chat.postMessage({
        channel,
        thread_ts: threadTs,
        text: "Info: Empty search results from RTS."
      });
      return;
    }

    // ContextGraph walk
    let pathTrace = '';
    try {
      const graphResult = await mcpClient.callTool('search_context', { query: text });
      pathTrace = graphResult.content[0]?.text || '';
    } catch (e: any) {
      // Timeout fallback
      await client.chat.postMessage({
        channel,
        thread_ts: threadTs,
        text: "Warning: ContextGraph query timeout/error. fallback to display."
      });
    }

    // Store states
    searchInitiators.set(threadTs, userId);
    searchStateTime.set(threadTs, Date.now());
    shortTermMemory.set(threadTs, rtsResponse.context);

    // Build Block Kit UI components
    const blocks: any[] = [
      {
        type: 'carousel',
        cards: [
          {
            type: 'card',
            card: {
              title: { type: 'plain_text', text: 'Search Match Context' },
              subtitle: { type: 'mrkdwn', text: 'distilled details' },
              body: { type: 'mrkdwn', text: `Search Query: "${text}"` }
            }
          }
        ]
      },
      {
        type: 'data_table',
        columns: [
          { header: 'User', key: 'user' },
          { header: 'Message', key: 'text' }
        ],
        rows: rtsResponse.context.messages.slice(0, 5).map((m: any) => ({
          user: m.user,
          text: m.text
        }))
      },
      {
        type: 'alert',
        alert: {
          level: 'info',
          text: {
            type: 'mrkdwn',
            text: `*Graph Thinking Path:* \`${renderGraphPath(pathTrace)}\``
          }
        }
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: { type: 'plain_text', text: 'Save to Wiki' },
            action_id: 'save_to_wiki',
            value: JSON.stringify({
              url: rtsResponse.context.files?.[0]?.url_private || 'http://mock-file-url',
              thread_ts: threadTs,
              isExpired: text.includes('expired_state')
            })
          },
          {
            type: 'button',
            text: { type: 'plain_text', text: 'Ingest to Graph' },
            action_id: 'ingest_to_graph',
            value: JSON.stringify({
              text: rtsResponse.context.messages.map((m: any) => m.text).join('\n'),
              thread_ts: threadTs
            })
          }
        ]
      }
    ];

    await client.chat.postMessage({
      channel,
      thread_ts: threadTs,
      text: 'Here is your search results summary:',
      blocks
    });
  } catch (error: any) {
    logger.error('Error handling search:', error);
  }
}

// Button Clicks Handlers
app.action('save_to_wiki', async ({ body, ack, client, logger }) => {
  await ack();
  const msg = body as any;
  const actionValue = JSON.parse(msg.actions?.[0]?.value || '{}');
  const threadTs = msg.container?.thread_ts || msg.message?.ts || actionValue.thread_ts || '';
  const channelId = msg.channel?.id || actionValue.channel || searchChannels.get(threadTs) || '';
  console.log(`[Agent] save_to_wiki click: threadTs="${threadTs}", channelId="${channelId}", searchChannels=${JSON.stringify(Array.from(searchChannels.entries()))}`);
  const initiator = searchInitiators.get(threadTs);

  // Debounce Protection
  const clickKey = `${msg.user.id}-save-${threadTs}`;
  if (clickLocks.has(clickKey)) {
    return;
  }
  clickLocks.add(clickKey);
  setTimeout(() => clickLocks.delete(clickKey), 500);

  // User click mismatch check
  if (initiator && msg.user.id !== initiator) {
    await client.chat.postEphemeral({
      channel: channelId,
      user: msg.user.id,
      text: "Error: Button click by a different user than the search initiator."
    });
    return;
  }

  // Expired state check
  if (actionValue.isExpired) {
    await client.chat.postEphemeral({
      channel: channelId,
      user: msg.user.id,
      text: "Error: Interactive event payload contains expired state data."
    });
    return;
  }

  try {
    const res = await runWikiCli('save', actionValue.url);
    
    // Suggest ingestion
    await client.chat.postMessage({
      channel: channelId,
      thread_ts: threadTs,
      text: `Success: Wiki page compiled successfully at \`${res.file}\`.\nWould you like to Ingest to Graph now?`,
    });

    // Run scaffold next
    await runWikiCli('scaffold', '');
  } catch (error: any) {
    // Zero-data copy fail clean
    shortTermMemory.delete(threadTs);
    
    await client.chat.postMessage({
      channel: channelId,
      thread_ts: threadTs,
      text: `Error: Save to Wiki failed (${error.message}). Memory context wiped.`,
    });
  }
});

app.action('ingest_to_graph', async ({ body, ack, client, logger }) => {
  await ack();
  const msg = body as any;
  const actionValue = JSON.parse(msg.actions?.[0]?.value || '{}');
  const threadTs = msg.container?.thread_ts || msg.message?.ts || actionValue.thread_ts || '';
  const channelId = msg.channel?.id || actionValue.channel || searchChannels.get(threadTs) || '';
  console.log(`[Agent] ingest_to_graph click: threadTs="${threadTs}", channelId="${channelId}", searchChannels=${JSON.stringify(Array.from(searchChannels.entries()))}`);
  const initiator = searchInitiators.get(threadTs);

  if (initiator && msg.user.id !== initiator) {
    await client.chat.postEphemeral({
      channel: channelId,
      user: msg.user.id,
      text: "Error: Button click by a different user than the search initiator."
    });
    return;
  }

  try {
    await mcpClient.callTool('ingest_text', { text: actionValue.text });
    await client.chat.postMessage({
      channel: channelId,
      thread_ts: threadTs,
      text: `Success: Ingested to graph database successfully.`,
    });
  } catch (error: any) {
    await client.chat.postMessage({
      channel: channelId,
      thread_ts: threadTs,
      text: `Error: Ingest to Graph failed (${error.message}). Transactions rolled back.`,
    });
  }
});

async function main() {
  await mcpClient.start();
  await app.start(PORT);
  console.log(`⚡️ Reference Agent Fixture is running on port ${PORT}!`);
  
  const shutdown = async () => {
    console.log('Shutting down Agent Fixture...');
    mcpClient.stop();
    await app.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(console.error);
