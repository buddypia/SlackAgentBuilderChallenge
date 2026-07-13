# Slack Agent Builder Challenge

* **元URL**: [https://slackhack.devpost.com/](https://slackhack.devpost.com/)
* **サイト**: Slack Agent Builder Challenge
* **公開日**: 2026-05-20
* **取得日時**: 2026-07-13T01:03:35

### よくある質問 (FAQ) 要約

### デベロッパーサンドボックスとユーザー上限（重要）
- **必須要件**: 審査員がテストするためにサンドボックスURLの提出とアクセス権付与が必須。
- **サンドボックスのコード**: `SABC-7X2K-M9PL-4QFN` (大文字小文字を区別)。
- **8人ユーザー上限の制限**: サンドボックスはEnterprise組織扱いであり、上限は8ユーザー。初期状態で7個のデモアカウントが入っているため、そのままでは他の人を招待できません。
- **解決策 (デモアカウントの無効化)**:
  1. ワークスペース名ではなく、左上ヘッダーの「組織名」をクリック。
  2. **Tools & settings** ➔ **Organization settings**（別タブで管理画面が開く）を選択。
  3. **People** ➔ **Members** を選択。
  4. デモアカウントのチェックボックスを選択し、**Deactivate** をクリックして無効化。
  5. 審査員アカウント (`slackhack@salesforce.com` と `testing@devpost.com`) を「メンバー」権限（ゲストではなく）で招待。

### 開発技術とプロジェクト応募ルール
- **使用技術**: Slack AI、MCPサーバー統合、RTS APIのいずれか1つ以上（組み合わせも可）。
- **トラック**: 1プロジェクトあたり1つのトラックにのみ応募可能。
- **既存アプリの持ち込み**: 「Slack Agent for Organizations」トラックのみ許可。ハッカソン期間中に大幅なアップデートを行い、Marketplaceに申請する必要があります。他の2つのトラックは新規開発のみ。

### 提出物の詳細（アーキテクチャ図とデモ動画）
- **アーキテクチャ図**: Slack UI、アプリのロジック、使用コア技術（AI/MCP/RTS）、外部システム/DB、およびデータの流れを明記したビジュアルマップ（テキストやツールのリスト、AI生成テキストのスクショは不可）。
- **デモ動画**: 約3分間。審査員は3分以降は見ない可能性があるため、最初の60秒に重要なコンテンツをまとめること。
- **Slack App IDの確認**: `api.slack.com/apps` の Basic Information の App Credentials セクションに表示される、"A" から始まる英数字の文字列。

### Marketplace（App Directory）申請の注意点
- サンドボックス環境からはMarketplaceへの申請・公開はできません。
- 申請するには本番環境（無料のSlackワークスペースで構わない）にアプリをデプロイし、5つ以上のアクティブワークスペースにインストールされている等の要件を満たした上で申請する必要があります。

## 概要 (Description)
Whether it's your first agent or your fiftieth - Slack is where it ships.

## 本文 (Content)
**Do I need a Slack developer sandbox to participate?**

Yes — a provisioned Slack developer sandbox is required for submission. Judges will use the sandbox URL you provide to access and test your project, so it needs to be live and accessible before the deadline.

To provision a sandbox, please use the event code SABC-7X2K-M9PL-4QFN (case-sensitive). Once you've added it, you should be able to provision your sandbox through the [Slack Developer Program](https://api.slack.com/developer-program/join?utm_source=devpost&utm_medium=referral&utm_campaign=agent_builder_challenge).


**My sandbox is set up but invites aren't going through / teammates never get the email.**

A developer sandbox isn't a regular Slack workspace — it's a mini Enterprise org. That's why the usual "remove from workspace" option won't fix this. In a normal workspace, you manage members from Workspace settings. In a sandbox, user management lives one level up, in **Organization settings** — that's specifically where this needs to happen.

If your sandbox was set up with the default template, it came pre-loaded with 7 placeholder/demo users. Sandboxes cap out at 8 total users, so those placeholders fill the room before you can invite anyone else — including us.

**Fix it in 6 steps:**

-
##### Click your

**organization name**in the top-left sidebar (not the workspace name — one level up). - Hover
**Tools & settings**→ click**Organization settings**(opens the admin dashboard in a new tab). - Click
**People**→**Members**. - Find the placeholder/demo accounts (auto-generated fake users, not your team).
- Check the box next to each one → click
**Deactivate**above the list. This frees up the slots you need. - Invite our judges with their role set to
**Member**(not Guest):- slackhack@salesforce.com
- testing@devpost.com


Confirm both show up in your member list before you submit — that's your proof it worked.


⚠️ **This must be done at the organization level.** Removing someone from just the workspace won't free up the cap — their user record still exists at the org level underneath it.


**Do I need to be a Slack expert to compete?**

No. The hackathon is built for both seasoned Slack developers and developers who are new to the platform. The Slack CLI, Agent Builder templates, and starter docs are designed to get you to a working agent quickly.


**How do I get a Slack sandbox?**

Join the [Slack Developer Program](https://api.slack.com/developer-program/join?utm_source=devpost&utm_medium=referral&utm_campaign=agent_builder_challenge) — it's free, and it unlocks your developer sandbox. You'll receive sandbox access shortly after registering.


**What do I have to build?**

A NEW Slack application that uses at least one of: Slack AI capabilities, MCP server integration, or the Real-Time Search API. Your project must fit into one of the three tracks: New Slack Agent, Slack Agent for Good, or Slack Agent for Organizations (New or Existing).


**Do I have to use all three technologies?**

No — at least one is required. You're welcome to combine them, and creative combinations may stand out to judges.


**Can my team submit to more than one track?**

No. Per the official rules, "...develop an application that uses at least one (1) of these technologies: Slack AI capabilities, MCP server integration, or real-time search API, and fits into one (1) of the tracks..."


**Can my team submit to more than one Project?**

Per the official rules, "An Entrant may submit more than one Submission, however, each Submission must be unique and substantially different from each of the Entrant's other Submissions, as determined by the Sponsor and Devpost in their sole discretion." Each submission enters one track of your choosing — when you submit, you'll need to "Identify which track you are submitting to." Keep in mind that "Each Project is eligible for one (1) Prize," so the same project cannot win in multiple categories.


**Can I submit an existing app?**

Only in the Slack Agent for Organizations track, which is for new or existing commercially distributed apps that have been significantly and demonstrably updated during the submission period and submitted to the Slack Marketplace before the deadline. The other two tracks require new projects.


**Can I work in a team?**

Yes. Teams of up to four (4) eligible individuals are welcome.


**What language or framework should I use?**

Whatever you're comfortable with. The Bolt SDK is available in JavaScript, Python, and Java. The Slack CLI works across platforms.


**Is it okay to use AI coding assistants?**

Yes — "vibe coding" with AI assistants is welcome. Judges care about the final project, not how you wrote it. Judges will be scored based on the Judging Criteria: Technological Implementation, Design, Potential Impact and Quality of the Idea.


**What should my architecture diagram look like?**

Your architecture diagram should be a visual map of how your project is built — the components, where they live, and how they connect. Think of it as the thing a developer would hand a teammate to explain the system at a glance.

A good architecture diagram shows:

**The Slack surface**— how users interact with your agent (a channel, a slash command, a DM, etc.)**Your agent or app logic**— the core of your project, whether that's a Bolt app, Slack Agent Builder, or custom server**At least one required technology**— how you're integrating Slack AI capabilities, an MCP server, and/or the RTS API**Any external systems or data sources**your agent calls out to (APIs, databases, third-party tools, etc.)**The flow between them**— arrows or connectors showing how data and events move through the system

**What it should NOT be:**

- A screenshot of AI-generated text describing your project
- A bulleted list of tools and technologies
- A text block explaining your architecture in paragraph form


Standard tools for creating architecture diagrams include [Lucidchart](https://www.lucidchart.com), [Miro](https://miro.com), [Excalidraw](https://excalidraw.com), [Draw.io](https://draw.io), Google Slides, and Figma — though any tool that produces an actual visual diagram is fine. Export it as an image and upload it using the **Devpost file upload field** on your submission form.


**How long should my demo video be?**

Around three minutes. Judges aren't required to watch beyond three minutes, so put your strongest material at the start.


**Where do I ask questions during the hackathon?**

The official hackathon Slack channel is the fastest way to reach the Devpost team and Slack team.


**How do I find my Slack App ID? **

Your App ID is generated when you create your Slack app and is the same identifier used when your app is submitted to the Slack Marketplace. To find it, sign in at[ api.slack.com/apps](https://api.slack.com/apps), click on your app, and look on the Basic Information page — your App ID is listed in the App Credentials section. It's an alphanumeric string that starts with "A" (for example, A01AB2CDE3F). If you've submitted to the Slack Marketplace, that same App ID is what you'll paste into the Slack App ID field on your Devpost submission.


**How do I share my Slack developer sandbox with slackhack@salesforce.com and testing@devpost? **

You'll need to invite both email addresses to the sandbox workspace where your agent is installed so judges can test your project end-to-end. To do this:

-
Open your Slack developer sandbox in the Slack desktop or web app.

-
Click your workspace name in the top-left corner and select

**Invite people to [Workspace Name]**. -
Enter both email addresses —

**slackhack@salesforce.com**and**testing@devpost.com**. -
Set the role to

**Member**(rather than Single-Channel or Multi-Channel Guest) so testers have full access to the channels and features your agent depends on. -
Send the invitations and confirm both accounts appear in your workspace's member list before you submit.


Also include the workspace URL (e.g., https://your-sandbox.slack.com) on the Devpost submission form, and double-check that your agent is installed and authorized in that same sandbox. Without active access to a working sandbox, judges may not be able to evaluate your project. For more on managing your sandbox, see the[ Slack Developer Sandboxes docs](https://docs.slack.dev/tools/developer-sandboxes/).


**If I’m submitting to the Slack Agent for Organizations Track, how do I submit to the Slack Marketplace? **

-
There are

[core requirements](https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements/)which must be met in order to submit. -
Don’t forget to get your App ID and input in on your submission form

-
Be sure to submit to the Slack Marketplace before the hackathon deadline!



**Can I submit my app to the Slack Marketplace from a developer sandbox?**

No. Apps submitted to the Slack Agent for Organizations track must be built in a production workspace — developer sandboxes are for testing and judging only and cannot be used to distribute an app to the Slack Marketplace. If you don't have a production workspace, create a free Slack workspace to build and deploy your app, then use your developer sandbox for testing.


**How do I find my App ID? **

Find your Slack app's ID in the [app settings](https://api.slack.com/apps) under Basic Information.
