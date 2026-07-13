import { spawn, ChildProcess } from 'child_process';
import readline from 'readline';

export class McpClient {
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
  private handshakeTimeout: NodeJS.Timeout | null = null;
  private restartTimeout: NodeJS.Timeout | null = null;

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

      // Stream Error Listeners to prevent EPIPE/unhandled errors crashing parent
      this.process.stdin?.on('error', (err) => {
        console.error("MCP stdin error:", err);
      });
      this.process.stdout?.on('error', (err) => {
        console.error("MCP stdout error:", err);
      });
      this.process.stderr?.on('error', (err) => {
        console.error("MCP stderr error:", err);
      });

      this.process.on('error', (err) => {
        console.error("MCP process spawn error:", err);
        if (this.handshakeTimeout) {
          clearTimeout(this.handshakeTimeout);
          this.handshakeTimeout = null;
        }
        this.cleanup(new Error(`MCP spawn error: ${err.message}`));
        reject(err);
      });

      if (!this.process.stdout || !this.process.stderr) {
        const err = new Error("Failed to initialize standard streams for MCP process");
        if (this.handshakeTimeout) {
          clearTimeout(this.handshakeTimeout);
          this.handshakeTimeout = null;
        }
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
        } catch (e: any) {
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
            this.restartTimeout = setTimeout(() => {
              this.restartTimeout = null;
              this.initPromise = this.initProcess();
              this.initPromise.catch(console.error);
            }, backoff);
          } else {
            console.error(`MCP process crashed too many times. Max attempts (${this.maxRestartAttempts}) reached.`);
          }
        }
      });

      // Handshake procedure with 5000ms timeout mechanism
      this.handshakeTimeout = setTimeout(() => {
        this.handshakeTimeout = null;
        const err = new Error("MCP handshake timeout");
        this.cleanup(err);
        reject(err);
      }, 5000);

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
              if (this.handshakeTimeout) {
                clearTimeout(this.handshakeTimeout);
                this.handshakeTimeout = null;
              }
              this.isInitializing = false;
              this.isInitialized = true;
              this.restartAttempts = 0; // reset retry counter on successful connection
              resolve();
            },
            reject: (listErr: any) => {
              console.error("Failed to retrieve tools list from MCP server:", listErr);
              if (this.handshakeTimeout) {
                clearTimeout(this.handshakeTimeout);
                this.handshakeTimeout = null;
              }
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
          if (this.handshakeTimeout) {
            clearTimeout(this.handshakeTimeout);
            this.handshakeTimeout = null;
          }
          this.isInitializing = false;
          this.cleanup(initErr);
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
          clientInfo: { name: "slack-chiebukuro-agent", version: "1.0.0" }
        }
      });
    });
  }

  private cleanup(err: Error) {
    if (this.handshakeTimeout) {
      clearTimeout(this.handshakeTimeout);
      this.handshakeTimeout = null;
    }
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    if (this.process) {
      try {
        this.process.kill('SIGKILL');
      } catch (e) {
        console.error("Error killing MCP process in cleanup:", e);
      }
      this.process = null;
    }

    if (!this.isInitializing && !this.isInitialized && this.initPromise === null && this.pendingRequests.size === 0) {
      return;
    }

    this.isInitializing = false;
    this.isInitialized = false;
    this.initPromise = null;
    
    // Copy and clear pending requests first to prevent recursion
    const pending = Array.from(this.pendingRequests.values());
    this.pendingRequests.clear();
    for (const p of pending) {
      try {
        p.reject(err);
      } catch (e) {
        // ignore
      }
    }
  }

  public stop() {
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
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

  public async callTool(name: string, args: any, timeout = 1000): Promise<any> {
    if (!this.process) {
      console.log("MCP client process is not running. Attempting lazy re-initialization...");
      try {
        await this.start();
      } catch (err: any) {
        throw new Error(`MCP process is not running, and lazy re-initialization failed: ${err.message}`);
      }
    }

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
