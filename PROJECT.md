# Project: Slack Chiebukuro Agent

## Architecture
The project is structured as a TypeScript/Node.js application running a Slack Agent in Socket Mode. It acts as an orchestrator between the user, Slack's Real-Time Search (RTS) API, a ContextGraph MCP server (connected to Neo4j), and an LLM Wiki CLI tool.

### Architecture Components
- **Slack Socket Client**: Listens to Direct Messages and App Mentions using `@slack/bolt`.
- **RTS Ingestor**: Connects to Slack Web API to run `assistant.search.context` using action tokens.
- **ContextGraph Client**: JSON-RPC over stdio client that spawns and communicates with the `chiebukuro` MCP server.
- **LLM Wiki Manager**: Runs the `karpathy-llm-wiki` CLI to save and distill pages into Markdown files.
- **UX & Flow Manager**: Builds Block Kit messages containing Carousels, Cards, Tables, and Alert blocks.
- **Human-in-the-loop Guard**: Handles Slack interactive actions (button clicks) to trigger Wiki saves or Graph ingestions.

### Code Layout
```
/
├── .agents/                    # Agent metadata (no code/tests here)
├── src/
│   ├── index.ts                # Application entry point
│   ├── slack/
│   │   ├── client.ts           # Bolt Socket Mode client and event handlers
│   │   └── blocks.ts           # Block Kit templates and builders
│   ├── mcp/
│   │   └── client.ts           # Stdio JSON-RPC MCP client for chiebukuro
│   ├── wiki/
│   │   └── cli.ts              # Wrapper for karpathy-llm-wiki CLI
│   └── config.ts               # Configuration and environment variables
├── tests/
│   ├── unit/                   # Unit tests
│   └── e2e/                    # Opaque-box E2E test cases
├── package.json
├── tsconfig.json
└── README.md
```

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | Scaffolding & Socket Mode | Initialize project, Bolt Socket Mode, hello/onboarding message | none | DONE |
| 2 | RTS API Ingestion | Retrieve context using `assistant.search.context` and event action tokens | M1 | DONE |
| 3 | Chiebukuro MCP Integration | Spawn chiebukuro MCP server and query ContextGraph | M1 | DONE |
| 4 | Karpathy LLM Wiki Integration| Integrate LLM Wiki CLI, scaffold/distill wiki entries | M1 | DONE |
| 5 | Rich UX & HITL | Construct Carousel/Card/Table/Alert blocks and handle buttons | M2, M3, M4 | DONE |

## Interface Contracts
### Slack Client ↔ RTS Ingestor
- `searchSlack(query: string, actionToken: string): Promise<RTSContextResults>`
- Extracts message details, channels, and files.

### Slack Client ↔ ContextGraph Client (MCP)
- `queryGraph(query: string): Promise<GraphPath>`
- Spawns chiebukuro stdio process, calls `search_context` tool, and traces the Neo4j paths.

### Slack Client ↔ LLM Wiki CLI
- `saveToWiki(urlOrThread: string): Promise<WikiPage>`
- Runs `karpathy-llm-wiki save` and returns generated Markdown paths.

### UX Builder ↔ Slack Client
- `buildAgentResponse(results: SearchResults, path: GraphPath): BlockKitPayload`
- Returns Carousel of Cards, Data Table of facts, Alert showing thinking path, and approval buttons.

## Configuration & Environment Variables
- `SLACK_API_URL`: Override URL for Slack API calls (defaults to https://slack.com, used to redirect to local Mock Slack Server).
- `CHIEBUKURO_MCP_PATH`: Path to the chiebukuro MCP server stdio file (defaults to `/Users/a13973/dev/workspaces/chiebukuro/dist/src/mcp/stdio.js`).
- `WIKI_CLI_PATH`: Path to the karpathy-llm-wiki-cli binary (defaults to `~/.agents/skills/karpathy-llm-wiki-cli/bin/karpathy-llm-wiki`).

