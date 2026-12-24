# Chiebukuro Slack Agent

> **Status:** Archived hackathon entry. When a live Slack search fails or a graph query returns nothing, the bot shows prepared sample conversations and graph paths, so treat those replies as demo data. The Neo4j ContextGraph server is a separate project and is not included here.

An autonomous, goal-oriented Slack Agent orchestrator written in TypeScript and Node.js. It integrates **Slack's Real-Time Search (RTS) API**, the **`chiebukuro` Neo4j ContextGraph (via Model Context Protocol - MCP stdio server)**, and a **Karpathy-style `LLM Wiki` knowledge base** to assist users with contextual retrieval, graph relationship tracing, and markdown distillation.

---

## 🏗️ System Architecture

The application runs as a Node.js daemon in **Slack Socket Mode**, allowing it to listen to and reply to events without opening public HTTP ports or requiring reverse proxies (like Ngrok).

```mermaid
graph TD
    User([Slack User]) <-->|Message / Mention| SlackAPI[Slack API / Socket Mode]
    SlackAPI <-->|Socket Mode Connection| SlackAgent[Slack Agent Core - @slack/bolt]
    
    %% Internal flow
    SlackAgent -->|1. Fetch context on behalf of user| SlackAPI
    SlackAPI -->|Returns Message & File Context| SlackAgent
    
    SlackAgent <-->|2. Query Entity Connections| MCPClient[MCP Client]
    MCPClient <-->|JSON-RPC over stdio| MCPServer[Chiebukuro MCP Server]
    MCPServer <-->|Cypher Queries| Neo4j[(Neo4j ContextGraph)]
    
    SlackAgent <-->|3. Save / Distill Concept| WikiCLI[LLM Wiki CLI Wrapper]
    WikiCLI <-->|Execute Binary| WikiSystem[~/.agents/skills/karpathy-llm-wiki-cli]
    WikiSystem -->|Generate Markdown| WikiDocs[(Local Wiki Docs)]
    
    %% Memory Guard
    SlackAgent -.->|Volatile RAM Cache| SessionMemory[Zero-Data Copy Cache]
```

### Key Components
1. **Slack Socket Client**: Listens to Direct Messages and App Mentions using `@slack/bolt` and `@slack/web-api` configured for Socket Mode.
2. **RTS Ingestor**: Connects to the Slack Web API to execute `assistant.search.context` using action tokens dynamically passed by event payloads.
3. **ContextGraph Client (MCP)**: A JSON-RPC over stdio client that spawns and communicates with the `chiebukuro` Neo4j MCP server as a child process.
4. **LLM Wiki Manager**: Executes the `karpathy-llm-wiki` CLI to scaffold and distill conversations/pages into localized Markdown files.
5. **HITL Guard (Human-in-the-Loop)**: Handles Slack Block Kit interactive actions (button clicks) to prevent automatic writes to databases or local disks.

---

## 🔒 Security Model: Zero-Data Copy

To adhere to data compliance and privacy requirements:
* **Volatile RAM Storage**: Fetched Slack message and file contents are stored only in volatile memory (`Map` cache).
* **Automatic Eviction**: Unsaved context cached in memory is automatically evicted after **5 minutes** (300,000ms) or immediately upon write/CLI failure.
* **No Automatic DB Writes**: No data retrieved from the RTS API is persisted to the Neo4j database or local Markdown files without **explicit user authorization** (clicking the interactive `Save to Wiki` or `Ingest to Graph` buttons).

---

## 📂 Project Structure

```text
/
├── src/
│   ├── index.ts                # Application entry point
│   ├── config.ts               # Configuration and env variables
│   ├── slack/
│   │   ├── client.ts           # Bolt client, middlewares, event & action handlers
│   │   └── blocks.ts           # Block Kit UI templates (Carousels, Cards, Alerts)
│   ├── mcp/
│   │   └── client.ts           # Custom stdio JSON-RPC MCP client
│   └── wiki/
│       └── cli.ts              # karpathy-llm-wiki-cli shell wrapper
├── tests/
│   ├── unit/                   # Unit tests
│   └── e2e/                    # End-to-end integration tests & mocks
├── .env.example                # Template for environment variables
├── package.json                # Project dependencies and run scripts
└── tsconfig.json               # TypeScript compiler config
```

---

## 🛠️ Prerequisites & Setup

### 1. Requirements
* **Node.js**: v18.0.0 or higher
* **npm**: v9.0.0 or higher

### 2. Environment Variables Configuration
Create a `.env` file in the root directory by copying the example template:
```bash
cp .env.example .env
```

Open `.env` and fill in your Slack credentials and integration paths:
```env
SLACK_BOT_TOKEN=xoxb-your-slack-bot-token
SLACK_APP_TOKEN=xapp-your-slack-app-level-token
PORT=3000

# Optional integrations paths (Defaults will be used if omitted)
CHIEBUKURO_MCP_PATH=/Users/a13973/dev/workspaces/chiebukuro/dist/src/mcp/stdio.js
WIKI_CLI_PATH=~/.agents/skills/karpathy-llm-wiki-cli/bin/karpathy-llm-wiki
```

---

## 🚀 Running the Application

### 1. Install Dependencies
```bash
npm install
```

### 2. Development Mode
Run the application using TypeScript execution engine `tsx` for live reloading:
```bash
npm run dev
```

### 3. Production Mode
Compile the TypeScript code and run the generated JavaScript files:
```bash
npm run build
npm start
```

---

## 🧪 Testing

The repository contains unit tests and an extensive automated E2E (End-to-End) mock suite (consisting of **60 distinct test cases**) verifying connection onboarding, Zero-Data Copy boundaries, MCP timeouts, and interactive button clicks.

### Run Unit Tests
```bash
npm test
```

### Run End-to-End (E2E) Test Suite
The E2E tests run against a simulated Slack server to test rate-limiting, network failures, and token expiration without using your production credentials:
```bash
npm run test:e2e
```
