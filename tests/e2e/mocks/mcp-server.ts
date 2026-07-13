import readline from 'readline';
import fs from 'fs';
import os from 'os';
import path from 'path';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

function getBehavior(): string {
  try {
    const filePath = path.join(os.tmpdir(), 'mock-behavior.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return data.mcp || '';
    }
  } catch (e) {}
  return process.env.MCP_MOCK_BEHAVIOR || '';
}

const behavior = getBehavior();
if (behavior === 'crash_on_start') {
  process.exit(1);
}

rl.on('line', (line) => {
  const currentBehavior = getBehavior();
  if (currentBehavior === 'malformed') {
    process.stdout.write("{invalid json}\n");
    return;
  }
  
  if (currentBehavior === 'crash') {
    process.exit(1);
  }

  try {
    const request = JSON.parse(line);
    const id = request.id;
    const method = request.method;

    if (method === 'initialize') {
      if (currentBehavior === 'handshake_hang') {
        // Hang during handshake
        return;
      }
      const response = {
        jsonrpc: "2.0",
        id: id,
        result: {
          protocolVersion: "2025-06-18",
          capabilities: {
            tools: {}
          },
          serverInfo: {
            name: "mock-mcp-server",
            version: "1.0.0"
          }
        }
      };
      sendResponse(response);
    } else if (method === 'tools/list') {
      if (currentBehavior === 'handshake_hang') {
        return;
      }
      const response = {
        jsonrpc: "2.0",
        id: id,
        result: {
          tools: [
            {
              name: "search_context",
              description: "Search the ContextGraph for historical decisions and relationships",
              inputSchema: {
                type: "object",
                properties: {
                  query: { "type": "string" }
                },
                required: ["query"]
              }
            },
            {
              name: "ingest_text",
              description: "Ingest context text into Neo4j",
              inputSchema: {
                type: "object",
                properties: {
                  text: { "type": "string" }
                },
                required: ["text"]
              }
            }
          ]
        }
      };
      sendResponse(response);
    } else if (method === 'tools/call') {
      const toolName = request.params.name;
      const args = request.params.arguments || {};

      if (currentBehavior === 'timeout') {
        // Sleep for a long time to trigger timeout
        setTimeout(() => {}, 10000);
        return;
      }

      if (toolName === 'search_context') {
        if (currentBehavior === 'missing_content') {
          const response = {
            jsonrpc: "2.0",
            id: id,
            result: {}
          };
          sendResponse(response);
          return;
        }

        const query = args.query || '';
        let pathTrace = "[User: Jason] -[:PARTICIPATED_IN]-> [Conversation: Q3 Planning] -[:DECIDED]-> [Decision: Q3 Targets]";
        
        if (query.includes('cycle')) {
          pathTrace = "[Node: A] -[:LINKS]-> [Node: B] -[:LINKS]-> [Node: A]";
        } else if (query.includes('empty')) {
          pathTrace = "";
        }

        const response = {
          jsonrpc: "2.0",
          id: id,
          result: {
            content: [
              {
                type: "text",
                text: pathTrace
              }
            ]
          }
        };
        sendResponse(response);
      } else if (toolName === 'ingest_text') {
        if (currentBehavior === 'fail_ingest' || args.text?.includes('fail')) {
          const response = {
            jsonrpc: "2.0",
            id: id,
            error: {
              code: -32000,
              message: "Neo4j transaction failed: connection lost"
            }
          };
          sendResponse(response);
        } else {
          const response = {
            jsonrpc: "2.0",
            id: id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify({ ok: true, jobId: "mock-job-123" })
                }
              ]
            }
          };
          sendResponse(response);
        }
      }
    }
  } catch (e) {
    // ignore
  }
});

function sendResponse(response: any) {
  process.stdout.write(JSON.stringify(response) + '\n');
}
