# Overview | Slack Developer Docs

* **元URL**: [https://docs.slack.dev/ai/slack-mcp-server](https://docs.slack.dev/ai/slack-mcp-server)
* **サイト**: docs.slack.dev
* **公開日**: 2026-01-01
* **取得日時**: 2026-07-13T01:03:52

### Slack MCP (Model Context Protocol) サーバー概要

### MCPアーキテクチャの概要
MCPは、AIエージェントが外部データやツールを安全かつ統一された方法で発見・利用するためのオープン標準規格です。以下の3つのコンポーネントで構成されます。
- **MCP Host**: ユーザー対話用のAIアプリ（Cursor、Claude等）。
- **MCP Client**: Host側でServerと通信を行うためのブリッジ・アダプター。
- **MCP Server**: データベースやAPI（Slack等）の安全なラッパープログラム。

### Slack MCP サーバーが提供する機能（ツール）
1. **検索ツール**: ワークスペース内のメッセージ、ファイル、ユーザー、チャンネル、カスタム絵文字を検索。
2. **メッセージ管理ツール**: メッセージの送信・下書き、パブリック/プライベートチャンネル履歴の取得、スレッド取得、チャンネル作成、リアクション追加。
3. **Canvas管理ツール**: Slack Canvas（ドキュメント）の新規作成、更新、Markdown形式での読み取り。
4. **ユーザー管理ツール**: 詳細なプロフィール取得、特定チャンネルのメンバー一覧取得。

### プロトコルとエンドポイント
- **通信プロトコル**: Streamable HTTP上の JSON-RPC 2.0 (SSEや動的クライアント登録は非対応)。
- **エンドポイント**: `https://mcp.slack.com/mcp`

### セキュリティとアプリケーション識別
- MCPを利用するには、固定のApp IDを持つ登録済みのSlackアプリ（社内用、またはMarketplace公開用）が必要です。
- 管理者は通常のSlackアプリアプリ承認プロセスを通じて統合を承認・管理します。
- IP制限（Allowlist）を有効にしている場合は、MCPクライアントのIPアドレスを許可リストに追加する必要があります。

### 認証とトークン（OAuth 2.0）
- SlackはMCPクライアント向けの機密OAuth（Confidential OAuth）およびデスクトップクライアント向けのPKCEをサポートします。
- **認可エンドポイント**: `https://slack.com/oauth/v2_user/authorize`
- **トークンエンドポイント**: `https://slack.com/api/oauth.v2.user.access`
- **ディスカバリURL**: `https://mcp.slack.com/.well-known/oauth-protected-resource` および `oauth-authorization-server`。
- **必要なスコープ例**: 検索には `search:read.public`、履歴取得には `channels:history`、Canvas操作には `canvases:write` など、呼び出す機能に対応した各種権限が必要です。

## 概要 (Description)
Model Context Protocol (MCP) is an open standard designed to give AI agents a consistent, secure way to discover and use external data, tools, and services. MCP standardizes how applications provide context to LLMs.

## 本文 (Content)
# Overview

Model Context Protocol (MCP) is an open standard designed to give AI agents a consistent, secure way to discover and use external data, tools, and services. MCP standardizes how applications provide context to LLMs.

With the Slack MCP server, your integrated apps can search channels, send messages, and perform other Slack actions through MCP clients. Workspace admins can approve and manage all MCP client integrations, keeping your Slack data safe. This guide discusses the overall MCP architecture, offerings from Slack, and how to develop with the Slack MCP server.

## MCP overview[](https://docs.slack.dev#overview)

There are three components to MCP: the host, client, and server.

- The
**MCP host**is the user-facing application where you interact with the AI. The hosts's job is managing the overall user experience, taking requests, and coordinating the flow of communication. - The
**MCP client**is the component that handles the actual communication on the host side. You can think of this as a specialized bridge or adapter built into the host application. The host's job is to take the AI's internal request (i.e. "I need to read a file to answer this question") and translate it into a standard MCP request, maintaining a one-to-one connection with an MCP server. - The
**MCP server**is the gateway to a specific external tool or data source that the AI needs access to. It is a separate program that acts as a secure wrapper around a system like a database, file system, or an external API, like Slack. It's job is to tell the client what it can do ("I can`read_file`

,`query_database`

, etc."), translate and execute the standardized MCP request from the client, and enforce security by ensuring the AI only accesses what it's allowed to.

There are a few distinctions to make between MCP and APIs.

| Feature | APIs | MCP |
|---|---|---|
| Optimization | Software-to-software communication; deterministic integrations | AI model-to-data communication and agent interactions |
| Implementation | Client (developer) must read documentation and write code to invoke specific endpoints and process the output | Client (agent) can ask the server, "What tools can you offer?" at runtime. The server responds with machine-readable tool descriptions that match the token provided. The same input might result in different output across runs. |
| Output | Machine readable (JSON) and entity IDs | Human readable (markdown) with hydrated names for entities |

### Slack MCP server features[](https://docs.slack.dev#slack-mcp)

The Slack MCP server provides tools for searching through Slack, retrieving and sending messages, managing canvases, and managing users. Each of these tools provides useful functionality for interacting with Slack; combine them for comprehensive integrations that grasp your team's context and history.

#### Searching throughout Slack[](https://docs.slack.dev#searching)

The MCP server can search for a variety of information found throughout a Slack workspace:

- Messages and files — filter by date, user, and content type. Retrieve metadata and content.
- Users in a workspace — filter by name (with partial name matching), email, and user ID. Retrieve user details and statuses.
- Private and public channels — filter by channel name and description. Retrieve channel metadata.
- Emoji — returns the list of custom emoji available in the workspace.

#### Retrieving and sending messages[](https://docs.slack.dev#retrieving-sending-messages)

The MCP server can retrieve and send messages throughout a Slack workspace:

- Send messages — send messages to any type of conversation in Slack.
- Draft messages — draft, format, and preview messages directly within AI clients.
- Read channels — grab the complete message history of channels.
- Read threads — grab complete message thread conversations.
- Create a conversation/channel — creates a new Slack channel, group DM, or IM conversation on behalf of the authenticated user.
- Add reactions — adds an emoji reaction to a Slack message on behalf of the authenticated user.

#### Managing canvases[](https://docs.slack.dev#managing-canvases)

The MCP server can interact and modify Slack canvases:

- Create/update a canvas — create and share rich, formatted documents.
- Read a canvas — export canvases as markdown files.

#### Managing users[](https://docs.slack.dev#managing-users)

- Fetch user info — access complete user profile info, including custom profile fields and statuses.
- List channel members — retrieve a list of user IDs for members of a given Slack channel or conversation.

#### Example use cases[](https://docs.slack.dev#use-cases)

There are many possibilities with the Slack MCP server. Here are just a few ideas:

- Create an AI assistant in Slack that can search through your team's Slack history to answer questions, find past decisions, and provide context for current projects.
- Bring content from outside Slack into Slack via messages and canvases for discussion with coworkers.
- Bring content from Slack to AI agents, providing them full context of projects that exist across multiple products.

### Rate limits[](https://docs.slack.dev#rate-limits)

Like all Slack Web API methods, the Slack MCP server is subject to rate limits. Limits are enforced per tool or action type. Whether an action is performed via an MCP tool or directly through Slack Web API methods, the same rate limits apply. Here is the full list of MCP tools and their associated rate limit:

| MCP Tool | Rate Limit |
|---|---|
| Search messages & files | Special rate limits apply; consult
|

[Tier 4: 100+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 2: 20+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 2: 20+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 2: 20+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[method page documentation](https://docs.slack.dev/reference/methods/chat.postMessage/#rate_limiting)[Tier 3: 50+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 3: 50+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 2: 20+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 3: 50+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 2: 20+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 3: 50+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 3: 50+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)/[Tier 4: 100+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 4: 100+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)[Tier 4: 100+ per minute](https://docs.slack.dev/apis/web-api/rate-limits)## Transport protocol and endpoint[](https://docs.slack.dev#transport-protocol)

Slack supports JSON-RPC 2.0 over Streamable HTTP. All requests should be sent to:

`https://mcp.slack.com/mcp`



We do not support SSE-based connections or Dynamic Client Registration at this time.

## App Identity[](https://docs.slack.dev#app-identity)

MCP clients must be backed by a registered Slack app with a fixed app ID and hardcode that app ID. This allows Slack to:

- Let admins manage and approve your app/MCP client app using standard Slack app approval process.
- Associate requests with your app for logging, rate limits, and access control.
- Provide better support and visibility into usage.

If you're already using a Slack app for your integration, you can reuse it for MCP access.

Only directory-published apps or internal apps may use MCP.

## Security concerns[](https://docs.slack.dev#security)

When using the Slack MCP server, please be mindful about connecting to or utilizing other MCP servers at the same time. Different servers may have their own security, stability, and usage characteristics, so think carefully before mixing them together. Use judgment when evaluating what to connect and share across environments. Using these clients means giving them access to your Slack data so you can use it as context while interacting with those apps.

Audit MCP activity with the associated [audit logs](https://docs.slack.dev/reference/audit-logs-api/methods-actions-reference/#mcp-server).

Only apps published in the Slack Marketplace and internal apps can use MCP at this time; unlisted apps are prohibited from using MCP.

### IP allowlist[](https://docs.slack.dev#ip-allowlist)

If your app has [allowed IP address ranges](https://docs.slack.dev/concepts/security#verify) configured, requests to the Slack MCP server are subject to the same restrictions. API calls originating from IP addresses not on your allowlist will be rejected. Ensure that the IP addresses your MCP client uses are included in your app's allowed list.

## Authentication and Token Handling[](https://docs.slack.dev#authentication)

Slack supports confidential OAuth for MCP clients. You'll need to use your app's `client_id`

and `client_secret`

for Slack OAuth.

If your MCP client supports OAuth 2.0 Authorization Server Metadata (RFC 8414) per MCP spec, you can rely on that. Users go through OAuth consent and authorize the app. You can initiate this OAuth request from your UX following standard MCP metadata discovery files:

`https://mcp.slack.com/.well-known/oauth-protected-resource`

`https://mcp.slack.com/.well-known/oauth-authorization-server`


### OAuth URL and endpoints[](https://docs.slack.dev#oauth-endpoints)

- Authorization endpoint for Slack user tokens:
`https://slack.com/oauth/v2_user/authorize`

- Token endpoint for Slack user tokens:
`https://slack.com/api/oauth.v2.user.access`

(method docs[here](https://docs.slack.dev/reference/methods/oauth.v2.user.access)) - If you also want to generate bot tokens (for in-Slack experience), follow instructions
[here](https://docs.slack.dev/authentication/).

### OAuth scopes needed on user token for different tools[](https://docs.slack.dev#oauth-scopes)

| Tool | Scopes needed |
|---|---|
| Search messages/channels |
`search:read.public` |

[,](https://docs.slack.dev/reference/scopes/search.read.private)

`search:read.private`

[,](https://docs.slack.dev/reference/scopes/search.read.mpim)

`search:read.mpim`


`search:read.im`

`search:read.files`

`files:read`

`emoji:read`

`search:read.users`

`chat:write`

[,](https://docs.slack.dev/reference/scopes/channels.history)`channels:history`

[,](https://docs.slack.dev/reference/scopes/groups.history)`groups:history`

[,](https://docs.slack.dev/reference/scopes/mpim.history)`mpim:history`

`im:history`

[for public channels,](https://docs.slack.dev/reference/scopes/channels.write)`channels:write`

[for private channels,](https://docs.slack.dev/reference/scopes/groups.write)`groups:write`

[for direct messages,](https://docs.slack.dev/reference/scopes/im.write)`im:write`

[for multi-party DMs](https://docs.slack.dev/reference/scopes/mpim.write)`mpim:write`

`reactions:write`

[,](https://docs.slack.dev/reference/scopes/canvases.read)`canvases:read`

`canvases:write`

[,](https://docs.slack.dev/reference/scopes/users.read)`users:read`

`users:read.email`

[for public channels,](https://docs.slack.dev/reference/scopes/channels.read)`channels:read`

[for private channels,](https://docs.slack.dev/reference/scopes/groups.read)`groups:read`

[for multi-party DMs](https://docs.slack.dev/reference/scopes/mpim.read)`mpim:read`

Looking to use desktop clients? PKCE support is now available! Read more [here](https://docs.slack.dev/authentication/using-pkce).

## Available clients[](https://docs.slack.dev#partner-clients)

Another method of using the Slack MCP server (if building a Slack app is not your jam) is accessing it via a partner application. The Slack MCP server is available in these select partner-built clients, no coding needed:

## Related content[](https://docs.slack.dev#related)

✨ Check out our documentation on Developing agents [here](https://docs.slack.dev/ai/developing-agents).

✨ To search Slack data without connecting it to an AI, see documentation for the Real Time Search API [here](https://docs.slack.dev/apis/web-api/real-time-search-api). The Real Time Search (RTS) API offers access to Slack data via API call.
