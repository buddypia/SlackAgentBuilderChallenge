# AI in Slack overview | Slack Developer Docs

* **元URL**: [https://docs.slack.dev/ai/](https://docs.slack.dev/ai/)
* **サイト**: docs.slack.dev
* **公開日**: 2026-01-01
* **取得日時**: 2026-07-13T01:03:51

### SlackにおけるAI機能の概要

### 自律型エージェントの構築 (Build agents)
- **エージェントの定義**: Slack内で推論、ツールの使用、会話コンテキストの維持を行い、目標達成に向けて自律的に動作するAIアプリ。
- **ネイティブUI統合**: 分割表示（split-view）コンテナ、上部ナビゲーションのエントリポイント、アプリスレッド、テキストのストリーミング表示、推奨プロンプトなど、Slackネイティブなユーザー体験を提供する専用UIパーツを使用可能。

### Slackbot MCP クライアントとの連携 (Slackbot MCP Client)
- **概要**: リモートのMCP（Model Context Protocol）サーバーをSlackに接続可能。
- **動作**: 接続されると、ユーザーのプロンプトに基づいてSlackbotが自動的にMCPサーバーのツールを検出し、呼び出します。

### 外部AI向け Slack MCP サーバー (Slack MCP Server)
- **概要**: 外部のAIアプリが、MCP対応クライアントを通じてSlack内のチャンネル検索、メッセージ送信、Canvas管理、その他のアクションを実行できるようにします。
- **連携先**: CursorやClaudeなどのクライアントと連携が可能です。

### AI支援型開発とその他の統合 (Build with AI & Other integrations)
- **AI支援型開発**: AIコーディングアシスタントやIDEに対して、Slackプラットフォームのコンテキストをより適切に提供するためのガイド。
- **その他の連携方法**: エージェントだけでなく、ワークフローの自動化や、Salesforce AgentforceエージェントへのカスタムSlackアクションの組み込みなど、多様な方法でAIをSlackに統合可能。

## 概要 (Description)
Slack provides a set of tools, APIs, and platform features for bringing AI-powered experiences into the flow of work.

## 本文 (Content)
# AI in Slack overview

Slack provides a set of tools, APIs, and platform features for bringing AI-powered experiences into the flow of work.

## Build agents[](https://docs.slack.dev#build-agents)

Agents are autonomous, goal-oriented AI apps that can reason, use tools, and maintain context across conversations in Slack. They go beyond simple Q&A bots by planning actions, calling external systems, and iterating on results without constant human intervention.

Slack offers dedicated surfaces for agents, including a split-view container, top navigation entry point, app threads, text streaming, and suggested prompts. Use these alongside design best practices around trust, transparency, and bounded autonomy to build agents that feel native to Slack.

## Let Slackbot use your tools with the Slackbot MCP Client[](https://docs.slack.dev#slackbot-mcp-client)

The [Slackbot MCP Client](https://docs.slack.dev/ai/slackbot-mcp-client) lets you connect remote [MCP servers](https://modelcontextprotocol.io/) to Slack. Once connected, Slackbot discovers your server's tools and invokes them based on user prompts in conversation.

## Connect to Slack data with the Slack MCP Server[](https://docs.slack.dev#connect-mcp)

[The Slack MCP Server](https://docs.slack.dev/ai/slack-mcp-server) lets AI apps search channels, send messages, manage canvases, and perform other Slack actions through any MCP-compatible client. Connect it to clients like [Cursor](https://docs.slack.dev/ai/slack-mcp-server/connect-to-cursor) and [Claude](https://docs.slack.dev/ai/slack-mcp-server/connect-to-claude).

## Build with AI assistance[](https://docs.slack.dev#build-with-ai)

Give your AI coding assistant, IDE, or chat-based LLM better context about the Slack platform. Read about [AI-assisted development](https://docs.slack.dev/ai/build-with-ai) to set this up.

## Integrate AI in other ways[](https://docs.slack.dev#other-integrations)

AI doesn't have to only live in an agent. You can bring AI capabilities into Slack through [workflow automations](https://docs.slack.dev/ai/workflow-ai-integration) and [Salesforce Agentforce](https://docs.slack.dev/ai/customizing-agentforce-agents-with-custom-slack-actions).
