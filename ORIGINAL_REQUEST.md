# Original User Request

## Initial Request — 2026-07-13T02:55:31+09:00

An autonomous, goal-oriented Slack Agent integrating the `chiebukuro` Neo4j ContextGraph (via MCP stdio server) and a Karpathy-style `LLM Wiki` knowledge base using the Slack Real-Time Search (RTS) API.

Working directory: `/Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge`
Integrity mode: development

## Requirements

### R1. Slack Agent Shell (Socket Mode)
- Initialize a Node.js project using `@slack/bolt` and `@slack/web-api` configured for Socket Mode.
- Must run using the provided credentials (`SLACK_BOT_TOKEN=your-slack-bot-token` and `SLACK_APP_TOKEN=your-slack-app-level-token`).
- Listens to `@Chiebukuro Agent` app mentions and Direct Messages (DMs).

### R2. Real-Time Search (RTS) API Ingestion
- When queried, calls the `assistant.search.context` API using the event's `action_token` (from the event payload) on behalf of the user.
- Strictly adheres to the **Zero-Data Copy** rule: Slack message content fetched from the RTS API is processed dynamically in-context (short-term memory) and must not be saved to disk or DB without explicit user confirmation.

### R3. Chiebukuro ContextGraph Integration (MCP Client)
- Spawn the `chiebukuro` MCP stdio server (`npm run mcp` or `node dist/src/mcp/stdio.js` inside `/Users/a13973/dev/workspaces/chiebukuro`) as a child process.
- Communicate via JSON-RPC over stdio to call tools like `search_context`, `ingest_text`, and `upload_file`.
- Walk the Neo4j entity path to identify the connections (e.g. `User ➔ Conversations ➔ Decision ➔ Owner`).

### R4. Karpathy LLM Wiki CLI Integration
- Connect to the `karpathy-llm-wiki-cli` tool (binary at `~/.agents/skills/karpathy-llm-wiki-cli/bin/karpathy-llm-wiki`).
- Support capturing web pages or threads (`save` command) and distilling them (`scaffold` and compiling summaries) into `wiki/sources/` or `wiki/concepts/` markdown files.

### R5. Rich Block Kit UX (Agent Experience)
- Format responses dynamically using Slack's new agent Block Kit components:
  - **Carousel Block** containing **Card Blocks** for summarizing related documents, concepts, or contacts.
  - **Data Table Block** for displaying structured facts, claims, or task lists.
  - **Alert Block** (`level: info`) displaying the "Thinking Path" (思考経路) through the graph.
  - Avoid printing long "walls of text".

### R6. Human-in-the-loop Guardrails
- Ingesting a Slack thread, web link, or creating external resources must require explicit user approval via Block Kit buttons (e.g. `[Save to Wiki]`, `[Ingest to ContextGraph]`).

---

## Acceptance Criteria

### Connection & Basic Flow
- [ ] The app starts successfully with `npm start` and connects via Socket Mode.
- [ ] When mentioned (e.g., `@Chiebukuro Agent hello`), the agent replies ephemerally or in-thread with an onboarding guide.

### RTS & Knowledge Search
- [ ] Sending a query like `@Chiebukuro Agent "Jason과 Q3 보고에 대해 나눈 대화가 어딨지?"` triggers an RTS API query using the payload's `action_token`.
- [ ] The agent queries the `chiebukuro` MCP server and `llm-wiki` folder to locate matching entities and concept files.
- [ ] The agent returns the response as a Block Kit payload with:
  - A Carousel of Cards (links to Wiki pages or Slack threads).
  - A Data Table listing extracted facts/metadata.
  - An Alert block showing the Graph Thinking Path (e.g. `[Query: Q3] ➔ [Conversations] ➔ [Decision] ➔ [Wiki Page]`).

### Human-in-the-loop Actions
- [ ] The agent response includes active Block Kit buttons: `[Save to Wiki]` and `[Ingest to Graph]`.
- [ ] Clicking `[Save to Wiki]` triggers the `karpathy-llm-wiki` CLI to capture and distill the context into a Markdown page, and logs it.
- [ ] Clicking `[Ingest to Graph]` triggers the `chiebukuro` MCP `ingest_text` tool to write relationship nodes to Neo4j.
