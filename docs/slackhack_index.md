# Slack Agent Builder Challenge Documentation Index

このドキュメントは、[Slack Agent Builder Challenge (Devpost)](https://slackhack.devpost.com/) ハッカソンに関連する各種公式ドキュメントおよび外部解説ドキュメントを再帰的に取得し、日本語要約を付与したアーカイブインデックスです。

---

## 📂 ハッカソン概要・ルール関連 (Devpost公式ページ)

| ファイル名 | 元のURL/リソース | 主な内容 |
| :--- | :--- | :--- |
| 📄 [slackhack_overview.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_overview.md) | [slackhack.devpost.com](https://slackhack.devpost.com/) (Home) | ハッカソンの全体像、3つの開発トラック（New Agent、Agent for Good、Agent for Organizations）、賞金プール（総額$42,000）、提出物および審査基準。 |
| 📄 [slackhack_rules.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_rules.md) | [Rules](https://slackhack.devpost.com/rules) | ハッカソンの公式規則。タイムライン、参加資格（日本在住者は20歳以上）、応募ステップ、トラック要件、その他法的な免責事項。 |
| 📄 [slackhack_resources.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_resources.md) | [Resources](https://slackhack.devpost.com/resources) | Slack Developer Programへのリンク、サンドボックス環境のプロビジョニング、3大コア技術、学習イベント（Dev Huddles）、コミュニティサポートなどの開発リソース一覧。 |
| 📄 [slackhack_faq.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_faq.md) | [FAQ](https://slackhack.devpost.com/details/faq-slackagent-builder) | 開発サンドボックスのコード（`SABC-7X2K-M9PL-4QFN`）や8人制限の回避策（デモユーザーのDeactivate手順）、アーキテクチャ図の要件、Slack Marketplace申請時の本番環境デプロイ要件など、実用的な質問回答。 |
| 📄 [slackhack_dates.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_dates.md) | [Dates/Schedule](https://slackhack.devpost.com/details/dates) | 提出期限（2026年7月13日 PT）、審査期間、受賞者発表日（2026年8月11日 PT）のタイムライン。 |

---

## 🧩 Slack Developer 外部公式ドキュメント (再帰取得)

| ファイル名 | 元のURL/リソース | 主な内容 |
| :--- | :--- | :--- |
| 📄 [slackhack_ext_slack_ai.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_slack_ai.md) | [AI in Slack overview](https://docs.slack.dev/ai/) | Slack上のAI機能（自律型エージェント、Slackbot MCPクライアント、Slack MCPサーバー、AI支援型開発）の概要。 |
| 📄 [slackhack_ext_slack_agents.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_slack_agents.md) | [Building agents for Slack](https://docs.slack.dev/ai/agents) | Slackエージェントの定義（限定的な自律性、目標志向、ツール利用、メモリ）、従来のBotやワークフローとの違い、設計原則（Human-in-the-loopなど）、および配布方法（社内用・Marketplace）。 |
| 📄 [slackhack_ext_slack_mcp.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_slack_mcp.md) | [Slack MCP server](https://docs.slack.dev/ai/slack-mcp-server) | MCP（Model Context Protocol）の構成要素（Host、Client、Server）、Slack MCPサーバーが提供する検索・メッセージ・Canvas・ユーザー管理機能、認証（OAuth2/PKCE）と必要スコープ。 |
| 📄 [slackhack_ext_slack_rts_api.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_slack_rts_api.md) | [Real-time Search API](https://docs.slack.dev/apis/web-api/real-time-search-api) | LLM向けコンテキスト提供のために進化したリアルタイム検索APIの解説。ボット/ユーザートークンの利用、必要スコープ、セマンティック検索とキーワード検索、およびデータコピー・学習の禁止ルール。 |
| 📄 [slackhack_ext_slack_cli.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_slack_cli.md) | [Slack CLI](https://docs.slack.dev/tools/slack-cli/) | コマンドラインからSlackアプリを管理・作成・デプロイするためのCLIの役割、セットアップ、及びヘルプデスク・GitHub Issueなどのサポートリソース。 |
| 📄 [slackhack_ext_developer_sandboxes.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_developer_sandboxes.md) | [Developer sandboxes](https://docs.slack.dev/tools/developer-sandboxes) | 開発者向け無償Enterprise組織（サンドボックス）の仕様。パスワードレス認証、アクセス制御、同時アクティブ数（最大2）、ユーザー数制限（最大8）、有効期限（6ヶ月）などの詳細制限事項。 |
| 📄 [slackhack_ext_marketplace_guidelines.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_marketplace_guidelines.md) | [Marketplace app guidelines](https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements) | Marketplace公開にあたっての却下基準（メッセージのバックアップ禁止、5つ以上のアクティブな本番ワークスペースへのインストール実績）、提出メタデータ、UI/UX設計（オンボーディング、通知制御、Home/Messagesタブ）、および生成AIに関する特記事項。 |
| 📄 [slackhack_ext_quickstart.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_quickstart.md) | [Quickstart](https://docs.slack.dev/quickstart) | Slack CLIとBoltフレームワークを使用した、PythonおよびJavaScript (Node.js) による基本的なSlackアプリの新規立ち上げ・実行・Socket Modeのトークン取得（`SLACK_APP_TOKEN`、`SLACK_BOT_TOKEN`）・コードのカスタマイズフロー。 |
| 📄 [slackhack_ext_block_kit.md](file:///Users/a13973/dev/buddypia/hackathon/SlackAgentBuilderChallenge/docs/slackhack_ext_block_kit.md) | [Block Kit for agent experiences](https://slack.dev/build-richer-agent-experiences-with-block-kit/) | 壁テキストになりがちなAI応答をリッチ化するために追加された新コンポーネント（Card, Alert, Carousel, Data Table, Code）の解説と仕様。 |
