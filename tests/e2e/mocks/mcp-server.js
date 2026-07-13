"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// tests/e2e/mocks/mcp-server.ts
var import_readline = __toESM(require("readline"));
var import_fs = __toESM(require("fs"));
var import_os = __toESM(require("os"));
var import_path = __toESM(require("path"));
var rl = import_readline.default.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});
function getBehavior() {
  try {
    const filePath = import_path.default.join(import_os.default.tmpdir(), "mock-behavior.json");
    if (import_fs.default.existsSync(filePath)) {
      const data = JSON.parse(import_fs.default.readFileSync(filePath, "utf8"));
      return data.mcp || "";
    }
  } catch (e) {
  }
  return process.env.MCP_MOCK_BEHAVIOR || "";
}
var behavior = getBehavior();
if (behavior === "crash_on_start") {
  process.exit(1);
}
rl.on("line", (line) => {
  const currentBehavior = getBehavior();
  if (currentBehavior === "malformed") {
    process.stdout.write("{invalid json}\n");
    return;
  }
  if (currentBehavior === "crash") {
    process.exit(1);
  }
  try {
    const request = JSON.parse(line);
    const id = request.id;
    const method = request.method;
    if (method === "initialize") {
      if (currentBehavior === "handshake_hang") {
        return;
      }
      const response = {
        jsonrpc: "2.0",
        id,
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
    } else if (method === "tools/list") {
      if (currentBehavior === "handshake_hang") {
        return;
      }
      const response = {
        jsonrpc: "2.0",
        id,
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
    } else if (method === "tools/call") {
      const toolName = request.params.name;
      const args = request.params.arguments || {};
      if (currentBehavior === "timeout") {
        setTimeout(() => {
        }, 1e4);
        return;
      }
      if (toolName === "search_context") {
        if (currentBehavior === "missing_content") {
          const response2 = {
            jsonrpc: "2.0",
            id,
            result: {}
          };
          sendResponse(response2);
          return;
        }
        const query = args.query || "";
        let pathTrace = "[User: Jason] -[:PARTICIPATED_IN]-> [Conversation: Q3 Planning] -[:DECIDED]-> [Decision: Q3 Targets]";
        if (query.includes("cycle")) {
          pathTrace = "[Node: A] -[:LINKS]-> [Node: B] -[:LINKS]-> [Node: A]";
        } else if (query.includes("empty")) {
          pathTrace = "";
        }
        const response = {
          jsonrpc: "2.0",
          id,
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
      } else if (toolName === "ingest_text") {
        if (currentBehavior === "fail_ingest" || args.text?.includes("fail")) {
          const response = {
            jsonrpc: "2.0",
            id,
            error: {
              code: -32e3,
              message: "Neo4j transaction failed: connection lost"
            }
          };
          sendResponse(response);
        } else {
          const response = {
            jsonrpc: "2.0",
            id,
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
  }
});
function sendResponse(response) {
  process.stdout.write(JSON.stringify(response) + "\n");
}
