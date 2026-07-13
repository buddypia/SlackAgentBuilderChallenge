# Slack Agent Builder Challenge

* **元URL**: [https://slackhack.devpost.com/](https://slackhack.devpost.com/)
* **サイト**: Slack Agent Builder Challenge
* **公開日**: 2026-05-20
* **取得日時**: 2026-07-13T01:03:32

### 開発リソース要約

### 開発環境と参加の前提条件
- **Slack Developer Program**: 参加に必須。登録することで開発およびデモ用の「Slackデベロッパーサンドボックス」が無料で提供されます。
- **Slack Developer Sandboxes**: テスト用ワークスペースの設定方法やサンドボックスの仕様を解説しています。

### ハッカソン対象の3大コア技術
プロジェクトは以下のうち少なくとも1つを使用する必要があります：
1. **Slack AI capabilities & Agent Builder**: 組み込みAIを使用してエージェントを迅速に構築。HR、IT、セールス、サポート等のスターターテンプレートが用意されています。
2. **MCP (Model Context Protocol) サーバー統合**: オープン規格であるMCPを通じて、外部ツール、データソース、推論システムをSlackエージェントに接続します。
3. **Real-Time Search (RTS) API**: 必要に応じてリアルタイムのワークスペースコンテキストをエージェントに提供します。

### SDKと開発ツール
- **Bolt SDK**: JavaScript、Python、Javaをサポート。
- **Slack CLI**: `slack create agent`コマンドを使用して、テンプレートから即座にプロジェクトを生成可能。
- **Block Kit**: エージェントの応答に対してリッチで構造化されたインタラクティブなUIを設計可能。

### 学習イベントとコミュニティ
- **Slack Dev Huddles (LinkedInイベント)**:
  - **Ep05 (MCP & RTS API)**: 外部ツールの連携やリアルタイム検索APIの解説（アーカイブ公開中）。
  - **Ep06 (Slack Marketplace)**: アプリをMarketplace（App Directory）へ公開する手順を解説。
- **ハッカソン専用Slackチャンネル**: Slack Communityの `#slack-agent-builder-challenge` チャンネルにて、質問、チームメイトの募集（最大4名）、進捗共有が可能。

### 審査員の印象に残るプロジェクトのヒント
- 単なるチャットボットのUIラッピングではなく、具体的なワークフローの課題を解決すること。
- 指定のコア技術を必要不可欠な形で活用すること。
- 明確なインパクトを示すこと（社会貢献や組織での採用可能性）。
- デモビデオの最初の60秒を魅力的に作り込むこと。

## 概要 (Description)
Whether it's your first agent or your fiftieth - Slack is where it ships.

## 本文 (Content)
Everything you need to design, build, and ship a Slack agent- whether you've been building on Slack for years or this is your very first Slack create agent command. Start with the [Slack Developer Program](https://api.slack.com/developer-program/join?utm_source=devpost&utm_medium=referral&utm_campaign=agent_builder_challenge) to unlock your free sandbox, then dive into the docs, templates, and SDKs below.

#### Start Here (Required for All Participants)

-
[Slack Developer Program](https://api.slack.com/developer-program/join?utm_source=devpost&utm_medium=referral&utm_campaign=agent_builder_challenge): Required to participate. Joining unlocks your free Slack developer sandbox where you'll build and demo your agent. -
[Slack Developer Sandboxes](https://docs.slack.dev/tools/developer-sandboxes/): Provision your test workspace and learn how sandboxes work. -
[Slack Platform Docs](https://docs.slack.dev/): The home base for everything Slack platform.

#### 🧩 The Three Hackathon Technologies

Your project must use at least one of the following. Pick the one that fits your idea or combine them.

-
[Slack AI capabilities & Agent Builder:](https://docs.slack.dev/ai/)Use built-in AI to assemble agents quickly. Browse Agent Builder starter templates for HR, IT, Sales, and Support to skip past the boilerplate. -
[MCP (Model Context Protocol) server integration](https://docs.slack.dev/ai/slack-mcp-server/): Connect external tools, data sources, and reasoning systems to Slack agents through the open MCP standard. -
[Real-Time Search (RTS) API](https://docs.slack.dev/apis/web-api/real-time-search-api/): Surface fresh, in-workspace context to your agent the moment it's needed.

#### 🛠 SDKs & CLI

-
Bolt SDK: Available in

[JavaScript](https://docs.slack.dev/tools/bolt-js/),[Python](https://docs.slack.dev/tools/bolt-python/), and[Java](https://docs.slack.dev/tools/java-slack-sdk/). Pick whichever language you're most comfortable with. -
[Slack CLI:](https://docs.slack.dev/tools/slack-cli/)Spin up a new agent project in seconds with slack create agent. -
[Block Kit for richer agent experiences](https://slack.dev/build-richer-agent-experiences-with-block-kit/): Design an interactive, well-structured UI for your agent's responses.

#### 🎨 New to Slack? Start Here

If this is your first time building on Slack, including if you're a "vibe coder" who lives in AI-assisted IDEs, these are your fast tracks:

-
Run slack create agent from the

[Slack CLI](https://docs.slack.dev/tools/slack-cli/)to scaffold a working project from a template. -
Pick an

[Agent Builder template](https://docs.slack.dev/ai/agents/)(HR, IT, Sales, Support) and remix it into something new. -
Skim the

[Slack Platform Quickstart](https://docs.slack.dev/quickstart/)"Getting Started" path before diving into APIs. -
Join the #slack-agent-builder-challenge in the

[Slack Community](https://community.slack.com/archives/C0B397ZQ9FS)

#### 🧠 Going Deeper (For Experienced Slack Devs)

If you've shipped on Slack before, here's where to push:

-
Combine MCP + RTS to build agents that reason over live workspace context.

-
Architect for the Slack Marketplace from day one, especially if you're targeting the Slack Agent for Organizations track, which requires Marketplace submission before the hackathon deadline; here's the

[Slack Marketplace Core Guidelines](https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements/).

#### 🖥️ Slack Dev Huddles

-
**Slack Dev Huddles Ep05 — Slack MCP & RTS API →**[Watch Now](https://www.linkedin.com/events/7459691741944635392/)

Covers two of the three core technologies for this hackathon: MCP server integration and the Real-Time Search API. If you're wiring external tools and data into your agent, or surfacing live workspace context, this is the one to catch.


-
**Slack Dev Huddles Ep06 — Slack Marketplace → June 23 at 11am PT →**[Attend](https://www.linkedin.com/events/7472677238245875712/)

Walks through getting an app onto the Slack Marketplace — essential viewing if you're in the Slack Agent for Organizations track, where Marketplace submission before the deadline is part of the requirement.

#### 💬 Community & Support

-
[Hackathon Slack Channel](https://community.slack.com/archives/C0B397ZQ9FS)— Your direct line to the Devpost team and Slack team. This is where to ask questions, find teammates (*Up to 4 per team*), and share progress. -
[Slack Community](https://slack.com/community)— The broader developer community.

#### INSPIRATION:

Need a spark? The best submissions tend to:

-
Solve a real, specific workflow problem inside Slack rather than wrap a generic chatbot in a Slack UI.

-
Use one of the three required technologies in a way that wouldn't be possible without it.

-
Show clear impact — for Slack Agent for Good, that means a measurable social benefit; for Slack Agent for Organizations, that means real adoption potential.

-
Have a polished demo video. Judges spend ~5–7 minutes per project, so make the first 60 seconds count.
