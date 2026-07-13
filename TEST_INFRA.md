# TEST_INFRA — E2E Testing Infrastructure Spec

This document details the testing architecture, feature inventory, mock definitions, and test suite layout for verification of the Slack Chiebukuro Agent.

---

## 1. Feature Inventory (N=5)

The Slack Chiebukuro Agent implements five primary capabilities:

### Feature 1: Slack App Socket Mode Connection & Onboarding
- **Description**: The agent initializes and connects to Slack using Socket Mode (`SLACK_APP_TOKEN` + `SLACK_BOT_TOKEN`). It listens for Direct Messages (DMs) and App Mentions (`@Chiebukuro Agent`).
- **Required Behavior**:
  - Establishes WebSocket connections.
  - Successfully handles onboarding queries (e.g., `@Chiebukuro Agent hello` or DM `help`).
  - Replies in-thread or ephemerally with a structured onboarding guide showing available commands and capabilities.

### Feature 2: Real-Time Search (RTS) API Context Ingestion (Zero-Data Copy)
- **Description**: Upon receiving user questions about historical conversations or facts, the agent uses the `action_token` from the event payload to query the Slack RTS API.
- **Required Behavior**:
  - Invokes the `assistant.search.context` Slack Web API endpoint on behalf of the user using the `action_token`.
  - Adheres to the **Zero-Data Copy** rule: message and file contents fetched via RTS are kept in volatile memory for processing during the session and are never persisted to disk or external databases without explicit user consent.

### Feature 3: ContextGraph Neo4j Integration (MCP Client)
- **Description**: The agent acts as an MCP client, spawning the `chiebukuro` ContextGraph MCP server over stdio and calling its graph search/ingestion tools.
- **Required Behavior**:
  - Spawns the MCP server child process: `node dist/src/mcp/stdio.js` inside `/Users/a13973/dev/workspaces/chiebukuro`.
  - Communicates via JSON-RPC 2.0 over standard input/output.
  - Calls `search_context` during a user query to trace connections in Neo4j (e.g., `User ➔ Conversations ➔ Decision ➔ Owner`).
  - Calls `ingest_text` when the user approves graph ingestion.

### Feature 4: Karpathy LLM Wiki CLI Integration
- **Description**: The agent integrates with the local `karpathy-llm-wiki-cli` binary to save, scaffold, and compile workspace insights.
- **Required Behavior**:
  - Invokes `~/.agents/skills/karpathy-llm-wiki-cli/bin/karpathy-llm-wiki` as a command-line process.
  - Supports the `save` command to capture a Slack thread or web link, and `scaffold` to compile summaries.
  - Writes distilled Markdown pages to `wiki/sources/` or `wiki/concepts/`.

### Feature 5: Rich UX Experience & Human-in-the-Loop (HITL) Guardrails
- **Description**: The agent constructs advanced Block Kit responses and implements interactive approvals for external operations.
- **Required Behavior**:
  - Assembles a structured Block Kit message containing:
    - A **Carousel Block** of **Card Blocks** for document summaries.
    - A **Data Table Block** for structured metadata/facts.
    - An **Alert Block** (`level: info`) presenting the Graph Thinking Path.
  - Includes interactive buttons `[Save to Wiki]` and `[Ingest to Graph]`.
  - Interacts with Slack's block action payloads to trigger Feature 3/4 execution *only* after explicit button clicks.

---

## 2. E2E Testing Architecture & Mocks

```
┌────────────────────────────────────────────────────────────────────────┐
│                             E2E Test Runner                            │
└──────┬───────────────────────┬──────────────────────────┬──────────────┘
       │ spawn                 │ inject events / assert   │ spawn
       ▼                       ▼                          ▼
┌──────────────┐       ┌──────────────┐           ┌──────────────┐
│ Slack Agent  │       │  Mock Slack  │           │   Mock MCP   │
│ (Under Test) │       │ Socket Server│           │    Server    │
└──────┬───────┘       └──────┬───────┘           └──────────────┘
       │                      ▲
       │ WebSocket / HTTP API │
       └──────────────────────┘
                  │ (target redirected via SLACK_API_URL)
                  ▼
          ┌──────────────┐
          │   Mock CLI   │ (karpathy-llm-wiki)
          └──────────────┘
```

The test runner spawns three key mocks to assert Slack Agent behavior without hitting external APIs:

### 2.1 Mock Slack Socket Mode Server
A local HTTP and WebSocket server that intercepts and simulates Slack behavior:
- **WebSocket Endpoint (`ws://localhost:PORT/websocket`)**:
  - Mimics Slack's Socket Mode protocol.
  - Sends simulated payloads (e.g., `app_mention` events, `message.im` events, and interactive block action payloads) inside JSON envelopes.
  - Verifies that the Slack Agent acknowledges received envelopes using standard WebSocket frame replies.
- **HTTP Endpoints**:
  - `POST /api/apps.connections.open`: Returns `ws://localhost:PORT/websocket` to redirect Socket Mode.
  - `POST /api/assistant.search.context`: Validates that `action_token` is passed, and returns mock conversations/messages/files matching the query.
  - `POST /api/chat.postMessage` / `POST /api/chat.postEphemeral` / `POST /api/chat.update`: Intercepts Block Kit payloads and stores them for assertions.

### 2.2 Mock MCP Server
A standalone Node script spawned by the agent as a child process:
- **Protocol**: JSON-RPC 2.0 over stdio (using readline to parse messages line-by-line).
- **Supported Methods**:
  - `initialize`: Returns protocolVersion `2025-06-18` and capabilities.
  - `tools/list`: Returns schemas for `search_context`, `ingest_text`, `create_upload_session`, `complete_upload`, `upload_file`, `ingest_url`, `get_ingestion_status`.
  - `tools/call`:
    - For `search_context`, returns mock Neo4j relationship paths (e.g., `[User: Jason] -[:PARTICIPATED_IN]-> [Conversation: Q3 Planning] -[:DECIDED]-> [Decision: Q3 Targets]`).
    - For `ingest_text`, returns `{ ok: true, jobId: "mock-job-123" }`.

### 2.3 Mock LLM Wiki CLI
A mock script targeting `~/.agents/skills/karpathy-llm-wiki-cli/bin/karpathy-llm-wiki`:
- Configured via shell path redirection during the test run.
- When invoked with `save <url_or_thread_ts>`, validates args and writes a mock markdown file to a temporary test directory representing `wiki/sources/`.
- Prints JSON or text outputs containing the status of the operation for the calling Node process to parse.

---

## 3. Test Suite Tiers (60+ Test Cases)

### Tier 1: Feature Coverage (>= 25 cases)
Tests verifying standard paths for all five features.
1. **TC-1.1**: Connects and establishes websocket connection in Socket Mode.
2. **TC-1.2**: App mention onboarding reply validation (block kit structure).
3. **TC-1.3**: Direct Message onboarding reply validation.
4. **TC-1.4**: Help command triggered in channels.
5. **TC-1.5**: Onboarding guide contains instructions for RTS, MCP, and Wiki.
6. **TC-2.1**: RTS search triggered by natural language queries.
7. **TC-2.2**: RTS request includes `action_token` extracted from event payload.
8. **TC-2.3**: RTS query parameters correctly configure channel types.
9. **TC-2.4**: Semantic search triggers with question-format query.
10. **TC-2.5**: Keyword search triggers with non-question query.
11. **TC-3.1**: Spawn chiebukuro MCP server process on agent startup.
12. **TC-3.2**: Send JSON-RPC `initialize` handshake to MCP server.
13. **TC-3.3**: Query chiebukuro tools list on client initialization.
14. **TC-3.4**: Execute `search_context` with user keywords via MCP.
15. **TC-3.5**: Parse graph path nodes/relationships and construct path trace.
16. **TC-4.1**: Execute LLM Wiki CLI `save` command with thread parameters.
17. **TC-4.2**: Verify Markdown compilation in `wiki/sources/`.
18. **TC-4.3**: Execute LLM Wiki CLI `scaffold` for concept compilation.
19. **TC-4.4**: Verify concepts compiled into `wiki/concepts/`.
20. **TC-5.1**: Response contains Carousel block of Card blocks.
21. **TC-5.2**: Response contains Data Table block of metadata.
22. **TC-5.3**: Response contains Alert block (`level: info`) showing thinking path.
23. **TC-5.4**: Response renders active HITL `[Save to Wiki]` and `[Ingest to Graph]` buttons.
24. **TC-5.5**: Click `[Save to Wiki]` triggers LLM Wiki CLI.
25. **TC-5.6**: Click `[Ingest to Graph]` triggers MCP `ingest_text` call.

### Tier 2: Boundary & Corner Cases (>= 25 cases)
Tests checking error conditions, input boundaries, and resilience.
1. **TC-2.10**: Expired or missing `action_token` in event payload (throws clear error).
2. **TC-2.11**: RTS rate limiting (Tier 4/3 response status mock: returns 429).
3. **TC-2.12**: Empty search results from RTS (displays empty state helper block).
4. **TC-2.13**: RTS network failure (graceful degradation, fallback to local wiki/graph).
5. **TC-2.14**: Large message payloads truncation verification.
6. **TC-2.15**: Guest user requesting search (access denied message).
7. **TC-2.16**: DM from unauthorized user outside allowed workspace.
8. **TC-2.17**: Search in Slack Connect channels (restricts search context to current channel only).
9. **TC-2.18**: Multiple concurrent mentions (process safety and websocket flow).
10. **TC-2.19**: Malformed RTS JSON payloads (robust parsing checks).
11. **TC-3.10**: MCP server stdio process crash (agent restarts child process automatically).
12. **TC-3.11**: MCP server sends malformed JSON-RPC message (agent logs error, remains alive).
13. **TC-3.12**: MCP query timeout (triggers fallback UX without hanging).
14. **TC-3.13**: `search_context` returns empty node list (handled gracefully).
15. **TC-3.14**: `ingest_text` Neo4j transaction fails (rolls back and posts Slack alert).
16. **TC-3.15**: Multiple concurrent MCP tool execution requests.
17. **TC-4.10**: LLM Wiki CLI binary missing or inaccessible (displays helpful warning).
18. **TC-4.11**: Wiki file write permissions error (graceful warning in Slack).
19. **TC-4.12**: CLI command timeout or hanging (process killed with SIGTERM).
20. **TC-4.13**: Distill command yields invalid markdown format.
21. **TC-5.10**: Double click on `[Save to Wiki]` (debounce protection).
22. **TC-5.11**: Button click by a different user than the search initiator (rejection message).
23. **TC-5.12**: Interactive event payload contains expired state data.
24. **TC-5.13**: Data Table contains too many columns (resizes/formats readable columns).
25. **TC-5.14**: Graph thinking path contains cycles (path renderer does not recurse infinitely).

### Tier 3: Cross-Feature Combinations (>= 5 cases)
Integrated paths verifying interaction between modules.
1. **TC-3.20**: **Search & Auto-Graph-Sync**: RTS query returns text -> updates short-term memory -> triggers `search_context` on MCP -> merges both contexts for the LLM.
2. **TC-3.21**: **Save-then-Ingest Workflow**: Clicking `[Save to Wiki]` executes CLI -> upon success, prompt suggests ingestion -> user clicks `[Ingest to Graph]` -> invokes MCP `ingest_text` referencing the generated Wiki page.
3. **TC-3.22**: **Context Graph Walk & Wiki Scaffold**: MCP `search_context` returns multiple linked nodes -> triggers CLI `scaffold` to compile a wiki index summarizing all entities.
4. **TC-3.23**: **Simultaneous Button Operations**: Multiple users click different buttons on the same Block Kit card concurrently (validates locks & states).
5. **TC-3.24**: **Zero-Data Copy Verification on Save Fail**: Clicking `[Save to Wiki]` fails -> memory data is wiped immediately instead of cached, preserving data privacy.

### Tier 4: Real-World Application Scenarios (>= 5 cases)
Complete end-to-end user journeys based on the requirements.
1. **TC-4.20**: **Onboarding to Search Journey**: User mentions the bot -> receives onboarding cards -> performs query `"Jason과 Q3 보고에 대해 나눈 대화가 어딨지?"` -> agent resolves user ID for Jason -> calls RTS search with `action_token` -> retrieves data-analytics thread -> renders Carousel/Data Table/Thinking path -> user completes flow.
2. **TC-4.21**: **Knowledge Distillation Journey**: User asks about a project status -> RTS locates scattered messages -> agent renders summary with `[Save to Wiki]` -> user clicks button -> agent creates `wiki/sources/q3_reporting.md` -> updates the Slack card to show success and link to wiki.
3. **TC-4.22**: **Graph Expansion Journey**: User queries context -> path shows missing decision maker node -> user approves `[Ingest to Graph]` -> agent runs MCP `ingest_text` -> user runs query again -> thinking path alert now shows the newly ingested relationships.
4. **TC-4.23**: **Privacy-Focused Workspace Journey**: Bot invoked in a shared private channel -> user requests summary of files -> agent filters out files the user doesn't have access to -> displays sanitized table -> user saves results to private wiki.
5. **TC-4.24**: **Rate-Limit & Retry Resilience Journey**: Agent handles high-load search request -> hits Slack 429 limit -> performs exponential backoff -> MCP server also experiences temporary CPU spikes -> agent queues queries and displays a "Thinking..." status block to user, finishing successfully when services recover.
