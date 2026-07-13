# Slack Marketplace app guidelines and requirements | Slack Developer Docs

* **元URL**: [https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements](https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements)
* **サイト**: docs.slack.dev
* **公開日**: 2026-01-01
* **取得日時**: 2026-07-13T01:03:58

### Slack Marketplace アプリガイドラインと公開要件の要約

### Marketplace掲載に不適切なアプリ（却下基準）
- メッセージデータのバックアップ/エクスポートを行うもの。
- 破壊的アクション（メッセージ・ファイルの一括削除など）を提供するもの。
- 不要または制限されたレガシー権限（`admin.*`、`identity.*`、`search:read` (レガシー)、`triggers:*` 等）を要求するもの。
- SlackデータをLLMのトレーニングに利用するもの。
- 過去28日間で**5つ以上のアクティブな本番ワークスペース**（サンドボックスを除く）にインストールされていないもの。

### 掲載情報（Listing）の要件
- **名称**: 固有かつ分かりやすく、統合する他社サービス名を含む場合は商標侵害に注意する。
- **短い説明文**: アプリの価値を明確にまとめ、画面上で途切れないよう**10語（英語）以内**にする。
- **長い説明文**: アプリが解決する課題やSlack内での動作、サポート方法をMarkdown形式で記述。
- **アセット類**: 高解像度のアプリアイコン、1600x1000px（アスペクト比 16:10）のスクリーンショット、30～90秒のYouTubeデモ動画。
- **直接インストール（Direct Install）**: Marketplaceから直接インストールできるようOAuth flowへのリダイレクトURLを設定。

### 関連Webページの要件（全て一般公開・ログイン不要であること）
- **ランディングページ**: 機能詳細、Add to Slackボタン、インストールの成功確認と初期設定手順、プライバシーポリシーへのリンク。
- **サポートページ**: 誰でも使える連絡窓口（メールまたはWebフォーム。別アカウント登録が必要なGitHub Issueのみ等は不可）。**2営業日以内**の返答が必須。
- **プライバシーポリシー**: 収集するデータ、用途、保持期間、データ削除・転送の申請方法、連絡先を明記。

### UI/UX・オンボーディングの原則
- **基本原則**: アクションに対する視覚的フィードバック（ローディング等）、明確なエラーメッセージ、アクティブなオンボーディングを提供し、行き止まり（デッドエンド）を作らない。
- **アカウント連携**: 手動マッピングは避け、ユーザーの認証に基づいた安全なアカウント連携フローを提供する。
- **通知（メッセージ送信）**: ユーザーによる頻度・種類の設定、バッチ・ダイジェスト化、設定者の明示。Slackbotへの通知、`#general` チャンネルへのデフォルト投稿、不要な `@channel` や `@everyone` の使用は禁止。
- **App Home（Homeタブ / Messagesタブ）**: Homeタブは未認証ユーザーにも役立つコンテンツ、設定、サポート情報を表示。使わない場合はタブ自体を無効にする。
- **各種インタラクション**:
  - **ショートカット**: 動詞で開始し、タイムアウトを防ぐため3,000ms以内に `200 OK` を返し、モーダル等を開く。
  - **スラッシュコマンド**: 競合を防ぐためアプリ固有のコマンド名を使用（例: `/[app]-help`）。`help` 入力時に利用案内を表示する。

### 権限設計とデータアクセス（セキュリティ）
- 最小権限の原則（Least Privilege）を遵守する。
- ユーザー認証時に `state` パラメータを使用して攻撃を防止する。
- すべての通信で TLS 1.2 以上を使用する。
- 署名付き秘密（Signing Secrets）または相互TLSを使用して、Slackからのリクエストであることを検証する。
- ユーザーデータへの広範なアクセスを伴うスコープ（`*:history`、`files:read`、`canvases:read` 等）を要求する場合、厳格な審査（Enhanced Review）の対象となります。

### Generative AI 活用アプリの追加要件
- AIによる不正確な要約や回答の可能性について免責事項（Disclaimer）をランディングページと長い説明文に明記する。
- 収集したSlackデータをLLMモデルのトレーニングに使用しないこと。
- 人間のレビューなしで法的・医療・HR等の重大な決定（Consequential decisions）をAIに自動で行わせない。
- アシスタント/エージェントUI（App Container内のAIエージェント表示）を利用する場合、有料プラン（Business+ / Enterprise+）が必要である旨の免責事項を掲載し、無料プランでも基本機能が動作するよう設計する。

### 公開後の維持要件
- 掲載情報の定期更新、サポートの継続、セキュリティ機能の追随、コラボレーター（共同開発者）の登録。アクティブ利用がない場合、またはサポート未応答やリンク切れが発生した場合は、掲載が停止（Delisted）されます。

## 概要 (Description)
Whether you’ve just started building an app, or are ready to submit one to the Slack Marketplace, this guide will help you prepare your app for the Slack Marketplace review.

## 本文 (Content)
# Slack Marketplace app guidelines and requirements

Whether you’ve just started building an app, or are ready to submit one to the Slack Marketplace, this guide will help you prepare your app for the Slack Marketplace review.

During the review, we’ll check that your app follows the guidelines below, which you’ll see summarized when you submit your app. Remember that your customers use Slack to communicate, collaborate and streamline processes while they’re at work. Consider how your app’s design and experience will help them do just that, and build a high-quality experience with that in mind.

This guide is subject to change and will reflect updates we make to the review process as we release new features and experiences in Slack. If you have any questions or feedback about this process or guide, we’d love to hear from you.

## Apps unsuitable for Slack Marketplace[](https://docs.slack.dev#suitable)

In the Slack Marketplace, our focus is to showcase apps that help our customers get work done more easily. For that reason, not every app may be the right fit for the Slack Marketplace. The list below is not exhaustive-the Slack Marketplace team may use their judgment to deny any app from being listed. Some apps are unsuitable for the Slack Marketplace, including apps that:

- export or backup message data.
- do not include functionality in Slack.
- use legacy/restricted scopes or methods, scopes that provide extensive access to workspace data without a clear use case that requires them, or coded workflow scopes (e.g.
`admin.*`

,`identity.*`

,`search:read`

,`workflow.steps:execute`

,`triggers:*`

). - facilitate destructive behavior (e.g., 'self-destructing' messages, bulk file deletion, bulk message deletion).
- embed Slack into another site.
- only use
[Sign in with Slack](https://docs.slack.dev/authentication/sign-in-with-slack/)functionality. - replicate Slack client functionality, or are third-party Slack clients.
- unnecessarily request a large number of scopes when there is a less permissive option.
- share sensitive personal information, such as financial or health information in Slack.
- circumvent product restrictions or admin controls in Slack.
- do not add value to the experience of using Slack.
- enable remote execution on a server via a downloadable third party script e.g terminal commands from Slack.
- facilitate the sharing of third party service accounts between multiple users.
- are installed on less than 5 active workspaces. Active workspaces are workspaces that have been used in the past 28 days (and that are not sandboxes).
*Note: this does not apply to security & compliance partners working with our Discovery API* - are in private beta, still being built, or have not been fully tested.
- enable financial transactions, including cryptocurrency transactions, or the minting or transfer of NFTs in Slack.
- use Slack data to train Large Language Models (LLMs).
- perform sentiment analysis/insight generation, unless the insights/analysis provide very clear value to customers, are limited to an aggregate level, and it is clear how they are determined.

In addition, coded workflows are currently not eligible for listing in the Slack Marketplace.

### Read our terms and policies[](https://docs.slack.dev#policies)

In addition to the above list of unsuitable use cases, you should also review our terms and policies. By distributing your app through the Slack Marketplace, you agree to abide by the following core policies and terms:

[App Developer Policy](https://docs.slack.dev/developer-policy)[Slack Marketplace Agreement](https://docs.slack.dev/slack-marketplace/marketplace-terms-conditions/slack-marketplace-agreement)[Security Review](https://docs.slack.dev/slack-marketplace/marketplace-terms-conditions/slack-security-review)[API Terms of Service](https://slack.com/terms-of-service/api)[Brand Guidelines](https://slack.com/brand-guidelines)

Apps that do not follow these terms will not be accepted in the Slack Marketplace.

Phew - if you've read through the above and still think your app is suitable for the Slack Marketplace, keep reading to find out more about what we look for.

## Your Slack Marketplace listing[](https://docs.slack.dev#listing)

If your app/service is a house, then your Slack Marketplace listing is the front door. People visiting your listing should be able to easily understand the problems your app solves, how it integrates with your service, and what the next steps are for getting started.

### Name[](https://docs.slack.dev#name)

A great name can help people understand what your app is all about. Choose a name that's unique, easy to remember, read, search for, and spell.

If your Slack app integrates with another service, include the name of that service in your app name. If you do not own the service, make sure to not infringe on any trademarks or copyright (e.g., *“Task notifications for Slack”* rather than *“Slack task notifications”*).

### Short description[](https://docs.slack.dev#short_description)

The short description should be used to sum up your app’s value. An app's short description is visible in Slack Marketplace search results and on app profile cards in Slack. This description should concisely state the value of your app and be attention-grabbing. Make sure to **keep it short and sweet at 10 words (or fewer)** so that it doesn’t get cut off anywhere. Please note: short descriptions do not support Slack [message formatting](https://slack.com/help/articles/202288908-format-your-messages).

![Example of how a short description appears in search results](/assets/images/google_calendar_short_description-afd4de7baf3049c9f6391e64fbc739e5.png)


### Long description[](https://docs.slack.dev#long_description)

In a long description, you can go into more detail about what your app can do. Your long description will help customers browsing the Slack Marketplace better understand the value of your app. While there is some flexibility in how you choose to describe your app, below are some points you should cover:

- If your app integrates with another service, include a brief overview of that service for those who may not be familiar.
- Clearly state the problem your app solves. Framing your app in this way helps people understand how they could use it.
- Provide a clear indication of how your app works in Slack. This helps people to understand what they can expect in Slack after installing your app.
- Use Slack
[message formatting](https://slack.com/help/articles/202288908-format-your-messages)to make the long description easier to read. - Emoji can be added to your long description using the
`:emoji-code:`

notation and will render in your Slack Marketplace listing, however be sure only to use standard[emoji codes](https://www.webfx.com/tools/emoji-cheat-sheet/)as custom emojis will not work. - Please don’t try to boost searchability by filling your long description with keywords that aren’t directly relevant to your app.

![Example of how a long description appears in Slack Marketplace](/assets/images/hiretron_long_description-8fe51ba7a39b5f43bcb55819fe8fb1ce.png)


### Icon[](https://docs.slack.dev#icon)

Your app icon should catch people's eye when they're scrolling through the Slack Marketplace. Make it unique, distinctive, and understandable. It should also be of high quality and resolution so that it doesn’t result in a blurry image in the Slack Marketplace.



### Images and screenshots[](https://docs.slack.dev#images)

We require apps in the Slack Marketplace to include app images in their listings. This is a great way to highlight key app features and give customers a clear idea of how your app works in Slack. Here are some things to keep in mind:

- Use high quality images.
- Use a 1600px by 1000px size (8:5 ratio).
- Show your app/service in the context of Slack, not other tools your service may integrate with.
- Use a .jpg, .jpeg, or .png file format, and make sure the size is under 2MB.

When showing an image of your app in Slack, adding text can help provide context. This is a good way to show your customer at a glance how your app will help them get their work done more seamlessly. Please note: if the image is low quality (blurry or with an incorrect aspect ratio) or completely unrelated to your app, we will return your submission.

![Helpdesk example screenshot](/assets/images/example_screenshot-1db7c4fa7fb5f72cdb22274a67b00bda.png)


### Video[](https://docs.slack.dev#video)

A high-quality video is an efficient way to show people what your app can do and help your potential customers get excited about how it might help them with their work. We strongly recommend you consider adding a video and offer these suggestions:

- Keep your video length between 30-90 seconds.
- Make sure your video is publicly-accessible YouTube link, not a link to a channel or playlist.
- Turn on closed captioning and turn off ads in YouTube's settings before submitting your link.
- Make sure your video shows how your app works in Slack.
- For screencasts, use a real-life Slack environment (e.g., realistic member names, profile pictures, and channel names). Make sure to show your production app in action, not the app you use to test during development.

### Pricing[](https://docs.slack.dev#pricing)

Slack allows you to charge users for your app. If you do so, you should handle payments securely and provide transparent information on your billing policy. You can select one of the following pricing models to be displayed on your app's listing page.

-
**Paid:**users pay to use your app. -
**Paid with free trial:**users pay to use your app, but there's a free trial available. -
**Free and paid plans available:**users don't need to pay to use your app, but there are paid features available. -
**Free:**your app is free! -
**Included with service subscription:**the app is free so long as users have a paid plan with your service.

### Language Support[](https://docs.slack.dev#languages)

Supporting multiple languages with your Slack app is great. Before adding this information to your app settings, it’s important to understand what it means to fully support a language:

- People can select to use your Slack app and any related service in this language entirely.
- All messages and interactive components sent by your app in Slack, as well as any other interfaces related to your service, are available in this language.

As this relates to the language used in your Slack Marketplace listing, this is entirely up to you! The only thing we ask is that the experience is consistent i.e. the language used for your descriptions, images, videos, and pages associated with your listing is consistent.

### Direct Install[](https://docs.slack.dev#direct_install)

Enabling direct install can be a great way to shorten the distance between discovering your app and installing it. With this enabled, instead of people having to visit your landing page to install your app:

They can install your app directly from your Slack Marketplace listing:

To configure this link on your [app's settings dashboard](https://api.slack.com/apps):

- Open the
*Basic Information*page - Scroll down to
*Installing Your App* - Select and enable
*Install from Slack Marketplace*

Things to note when enabling direct install:

- The URL you provide must HTTP 302 redirect to a fully qualified
`slack.com/oauth/v2/authorize`

URL, as per the[first step of the OAuth flow](https://docs.slack.dev/authentication/installing-with-oauth). - As installation of your Slack app will be accessible to anyone with a Slack workspace who views your Slack Marketplace listing, your onboarding flow needs to account for this. For instance, in the case of a Slack app that requires an account with a third party service to function, it is possible that people will install your Slack app without first having an account. Your Slack app’s onboarding flow should account for this and guide people to either create a new account or connect an existing account.

## Pages associated with your app[](https://docs.slack.dev#pages)

### Your landing page[](https://docs.slack.dev#landing)

Your landing page is the place for you to provide your potential customers with all the information they need to get started with your Slack app. There are some things that you should make sure to include:

- A clear overview of your Slack app, any associated services, and the problem your app solves.
- A detailed explanation of how your app works in Slack. Screenshots and GIFs are a good way to show people what they can expect in Slack after installing your app.
- A clear path to installing your Slack app, whether that is an Add to Slack button on your landing page or instructions for accessing your Add to Slack button.
- A clear path to using your app. Once people install your app to their workspace, they should be redirected to a page that confirms the installation was successful and provides clear next steps for getting started with your app.
- A clear link to your privacy policy.
- In addition your landing page needs to be publicly accessible (i.e. not behind a login) and should be an actual web page created specifically for your Slack app - not a link to a PDF, document or code repository.

![Google calendar landing page](/assets/images/google_calendar_landing_page-2f61d636261d6bcb9f6e2630e94e0902.png)


### Your support page[](https://docs.slack.dev#support)

We expect all Slack Marketplace developers to provide accessible and responsive support for their apps. You know your app best, which means you’re the expert when it comes to providing customers with a great support experience when they have questions or encounter issues. Please make sure your support follows these guidelines:

- There is a clear way to get in touch with your support if someone needs help, such as an email address or contact form.
- Getting support doesn’t require signing up for any additional accounts. While using GitHub issues or Twitter as support channels is completely reasonable, you must also provide support that does not require an additional account.
- Your support experience is responsive. We expect support requests to receive a response within
**2 business days**. - Your support page needs to be publicly accessible i.e. not behind a login.

### Your privacy policy page[](https://docs.slack.dev#privacy)

All Slack Marketplace apps must include a clear privacy policy that details how third-party data is handled and this page should be accessible on your app’s landing page. At a minimum it should include:

- What data is collected.
- How the data that is collected is used.
- How long data is kept.
- How an individual can request to access, transfer, or delete their data
- For deletion, this can be either a generalized statement regarding how someone can request deletion of their data, or language specific to applicable privacy law e.g GDPR/CCPA.

- Information on how to contact the service for making a request related to their data.
- At a minimum should be an email address or a webform.
- A physical address alone is not sufficient.


It’s important to think about how third-party data passes through your app. While your app may not make use of data as a feature of your product, it is possible that data is received by your service when your app is used (e.g., IDs from slash command payloads, data from system logging, etc.). If your app receives data but never uses it, this must be stated in your privacy policy.

## User experience[](https://docs.slack.dev#ux)

It goes without saying (but we’ll say it anyway): people should have a good experience using your Slack app! This encompasses everything from making sure an app meets basic utility requirements, all the way to the finer details of how your app interacts with people in Slack. As part of reviewing your submission to the Slack Marketplace we will install and test your Slack app to assess the user experience; below are some of the things we will be looking for.

### UI/UX Fundamentals[](https://docs.slack.dev#ux-fundamentals)

The Slack platform provides an extensive array of options for developers to choose from when building an app. However, the same general considerations someone makes when designing a website/desktop app/mobile app/any-kind-of-software-with-an-interface still apply. You should always look to create interfaces and experiences in your app that adhere to common best practices i.e what people expect from modern software. Some things to think about:

- ✅
**DO**provide clear visual feedback when a user takes an action e.g buttons appear ‘clicked’, information submitted is confirmed as submitted, loading gifs etc - ✅
**DO**provide explicit user guidance where needed e.g input hints - ✅
**DO**provide meaningful & actionable error messages e.g “You need to invite our app to the channel before you can use this command. Type /invite @bestapp and try again” rather than “Oops! something went wrong!”. - ✅
**DO**actively onboard first time users - help them get started! - ✅
**DO**make help and support easily accessible as part of using the app e.g include support information in your app “Home” tab by default - ✅
**DO**make it clear what the output will be for any given input e.g no “I didn’t realize it would post that in channel!” moments for users - ✅
**DO**clearly attribute app actions to a user where there could be confusion e.g no “who let this app post in this channel!?” moments for users - 🚫
**DON’T**lead users through one-way doors e.g users should always have an easy way to go back when completing an action with an app - 🚫
**DON’T**lead users to dead ends e.g no “well what do I do now?” moments for users

The above list is by no means exhaustive but you get the picture: give the folks using your app everything they need to make the most of it.

### Organization-ready deployment[](https://docs.slack.dev#org-ready-deployment)

Enabling [organization-ready deployment](https://docs.slack.dev/enterprise/organization-ready-apps) for your app allows people to deploy your app across multiple workspaces within an Enterprise organization. Since this is a powerful feature, it requires some thoughtful planning. In particular your app needs to be prepared to function in [Slack Connect](https://docs.slack.dev/apis/slack-connect/) channels where Slack users from another workspace in the organization will be able to interact with your app. Having a clear understanding how your app’s features work in this environment is a requirement for any app in the Slack Marketplace with organization-wide deployment enabled. To find out more about preparing your app head [here](https://docs.slack.dev/enterprise/organization-ready-apps).

### Onboarding[](https://docs.slack.dev#onboarding)

Good onboarding is transparent, directed, and designed to welcome a new customer to a product by setting them up for success! Onboarding is a broad topic and there are as many ways to do it as there are ways to build a Slack app, however here are some common things we think underpin a good experience (and a few that don’t):

- ✅
**DO**be transparent about where a user is within the onboarding flow e.g provides goals and clear progress markers - ✅
**DO**provide clear next steps - ✅
**DO**close the gap between installation and usage - get to the value! e.g. have people try out app features as part of onboarding - ✅
**DO**request explicit consent to send emails (if you intend to send messages to emails collected via the Slack API) - ✅
**DO**clearly surface ways to get support throughout the process - ✅
**DO**remember to think about onboarding in terms of both the installing user and first time users - both need to be guided! - ✅
**DO**provide a clear and easy way for users to connect their Slack account with your service’s account if required e.g a ‘connect account’ step that asks people to authorize the app. - 🚫
**DON’T**ask people to manually map external service accounts to Slack accounts (invites potential for human error/impersonation). - 🚫
**DON’T**leave users stranded e.g no “Hello? What do I do now?” moments for users - 🚫
**DON’T**make people think!

The above list is not exhaustive but should provide a fair idea of what we will be looking for when reviewing your app.

### Notifications and sending messages[](https://docs.slack.dev#notifications)

For many apps, notifications are the core of their service, and for many customers, notifications are what they think of when they think of Slack apps. A well timed, actionable notification has the potential to genuinely make someone’s working life *simpler, more pleasant, and more productive*. But with great power comes great responsibility! Poorly timed, persistent, uninformative notifications have the potential to ruin someone’s experience of using Slack. Here are some of the things we hope (and don’t hope) for from Slack Marketplace apps:

- ✅
**DO**provide a way for customers to configure notification type and frequency - ✅
**DO**make notifications relevant and actionable e.g message buttons! - ✅
**DO**try to batch-send high volume notifications or create digests - ✅
**DO**attribute notifications in shared spaces to the person who configured them e.g if notifications have been configured for a public channel, send an intro message into the channel to inform channel members of this fact and who configured them - ✅
**DO**double (triple) check notification copy for spelling and grammar - ✅
**DO**use[Block Kit](https://docs.slack.dev/block-kit)to create beautifully formatted, easily parsable notifications that deliver their message clearly and succinctly - 🚫
**DON’T**send notifications to people who would not expect to receive them - 🚫
**DON’T**spam people with high volume notifications - 🚫
**DON’T**impersonate a user on a workspace when sending messages - 🚫
**DON’T**send notifications to a user’s Slackbot channel. Use the app home Messages tab instead. - 🚫
**DON’T**use @channel, @everyone unless there is a supremely relevant and unavoidable reason (nearly never) - 🚫
**DON’T**post to a workspace’s #general channel by default.

### Home Tab[](https://docs.slack.dev#home)

The “Home” tab is one of the most powerful tools in your toolbox when it comes to building a robust user experience right in the heart of Slack. The highly customizable layout will allow you to provide an experience closer to using full-fledged standalone software. Here are some of our top tips on how to maximize the space:

- ✅
**DO**load relevant and useful content for any user on a workspace who views the tab regardless of whether they have authorized your app or not - ✅
**DO**adhere to standard UI best practices e.g. pagination for long lists, auto update view when changes are made by user etc - ✅
**DO**make support information clearly visible and surface any pricing plan information (if applicable) - ✅
**DO**use it as a place to surface app settings - ✅
**DO**allow people to customize how things are organized/presented (more relevant to apps who make heavy use of the “Home” tab) - ✅
**DO**understand who is viewing the tab and only show information they should have access to - ✅
**DO**think about the hierarchy of information and functionality being displayed e.g customers shouldn’t have to think too hard to do common tasks or find information - 🚫
**DON’T**enable the tab if the app does not use it. This doesn’t only include cases where it doesn’t load content, but also cases where the content is detracting from the experience of the app e.g a tab displaying only “[APP NAME] is installed on your workspace”.

### Messages Tab[](https://docs.slack.dev#messages)

The "Messages" tab is part of the App Home and is the equivalent of a direct message conversation between a user and your app. It is a great place for notifications along with more complex, conversation-like interactions.

- ✅
**DO**respond to users’ direct messages if the message input is enabled - 🚫
**DON’T**have this tab enabled if your app is not actively using it

### Shortcuts[](https://docs.slack.dev#shortcuts)

Shortcuts come in two flavors:

*Global shortcuts*: a great way to provide people with access to your app’s functionality anywhere in Slack via the quick switcher or by clicking on the plus icon to the left of the message field in Slack.

*Message shortcuts*: perfect for in-context use of your app and turning messages into action! Accessible via the ‘More actions’ menu on selected messages.

When working with shortcuts the following guidelines apply:

- ✅
**DO**start your shortcut name with a verb - ✅
**DO**acknowledge the request with a 200 OK response in 3000ms to avoid a timeout error - ✅
**DO**open a modal when the shortcut is used, send appropriate confirmation and error messages - ✅
**DO**understand that your shortcut is accessible to anyone on a workspace where your app is installed, so you should handle unrecognized users with grace and clarity. - 🚫
**DON’T**expose private channel metadata (e.g channel name, members) if sharing a message from a private channel using a message shortcut

### Slash Commands[](https://docs.slack.dev#slash)

Slash commands are a long lived stalwart of the Slack platform (and messaging software generally). Used by entering a forward slash and the given command in the message field or by clicking on the plus icon to the left of the message field in Slack. When working with slash commands:

- ✅
**DO**try to use a unique name for your slash commands in order to maximize discoverability and minimize the potential for name collisions e.g instead of`/help`

use`/[your_app_name]-help`

- ✅
**DO**respond with usage instructions when someone adds “help” or unknown input after the slash command - ✅
**DO**respond with a helpful and appropriate error message if something goes wrong - ✅
**DO**consider whether to respond with an ephemeral or in-channel message — it’s usually always best to use an ephemeral response to minimize disruption for others and allow your slash command to be used anywhere. - ✅
**DO**understand that your slash command is accessible to anyone on a workspace where your app is installed, so you should handle unrecognized users with grace and clarity. - ✅
**DO**use the[response_url](https://docs.slack.dev/interactivity/handling-user-interaction#message_responses)included in the slash command payload to respond to users - ✅
**DO**include a clear and useful hint and short description text for your slash command. - 🚫
**DON'T**overload a slash command with too many arguments. Whittle things down to key workflows and explore things like[message buttons](https://docs.slack.dev/reference/block-kit/block-elements/button-element)as ways for people to navigate your slash command functionality

### Work Objects[](https://docs.slack.dev#work-objects)

[Work objects](https://docs.slack.dev/messaging/work-objects-overview) add a whole new dimension to standard unfurls, making it possible to represent external content (e.g files, tasks, incidents, pull requests) in a structured way in Slack.

- ✅
**DO**respond with an error in the flexpane if authentication is required and a user is not authenticated to view an item or perform an action - ✅
**DO**respond with an error in the flexpane if a user*is*authenticated but does not have access to the resource - ✅
**DO**send the user an ephemeral message or DM with a helpful error message for non-authentication related errors - ✅
**DO**use Slack[message formatting](https://docs.slack.dev/messaging/formatting-message-text#basic-formatting)to ensure any markdown content is easy to read - ✅
**DO**ensure that blocks render cleanly with no broken images, cut off text, etc. - ✅
**DO**handle each entity type correctly and respond with appropriate content if multiple entity types are enabled

### Scope & Data access[](https://docs.slack.dev#data)

When developing your app for Slack, one of the most important things to bear in mind is the level of access it needs to work: the less access your app requests, the more comfortable users will feel about installing your app. From the customers’ perspective, they must give your app access for it to function and they may be reluctant to install apps that request a lot of access to their Slack data (particularly sensitive data like their message history).

- ✅
**DO**adhere to the ‘principle of least privilege’ when thinking about the scopes your app will use - ✅
**DO**provide clear reasons for each of the scopes you include in your submitted app. Don’t just tell us what the scope does (we know that already) but rather tell us how your app uses it - 🚫
**DON’T**include scopes in your submitted app intended for future functionality. We will only approve scopes related to functionality we can test - 🚫
**DON’T**request legacy/restricted scopes. See[here](https://docs.slack.dev#suitable)for more details

In addition to the above guidance there are some additional caveats worth thinking about before submitting:

- We are unlikely to approve broad access to workspace message/file data (e.g. user token *:history scopes) without a clear use case that requires them, such as
[Real-time Search](https://docs.slack.dev/apis/web-api/real-time-search-api/)or[MCP server](https://docs.slack.dev/ai/slack-mcp-server/developing/)functionality - We are unlikely to approve use of admin* scopes by apps submitting to the Slack Marketplace who are not part of our
[partner program](https://slack.com/intl/en-au/partners) - Use of user token scopes should only be used when your app is acting as your authenticating user and action needs to be performed from the user's perspective: for example, reading or starting group DMs for a specific user. We will return submissions where user token scopes are being used unnecessarily. To find out more about access tokens and how they work check out this
[doc](https://docs.slack.dev/authentication/tokens). - Be aware of unintentionally circumventing Slack's product limitations as they relate to access to data. In particular, for workspaces using Slack's free tier, message and file history is limited to 90 days. Your app shouldn't make it possible for people to access message and file data beyond this period.

### Optional scopes[](https://docs.slack.dev#optional-scopes)

Optional scopes allow users to choose which additional permissions to grant your app at install time. Scopes marked as required are always included; scopes marked as optional can be accepted or declined by the user without blocking installation. When using optional scopes, keep the following in mind:

- ✅
**DO**ensure that your required scopes cover everything needed for your app's core functionality. Your app should be fully usable with only its required scopes — optional scopes should enhance the core experience, not complete it - ✅
**DO**support a reinstallation flow that allows users to grant optional scopes at a later date. A user who initially declines an optional scope should be able to change their mind and easily re-authorize with the additional scopes - ✅
**DO**clearly communicate to users what functionality is unlocked by each optional scope on your app's landing page. Users should understand what they're gaining or missing - 🚫
**DON’T**place scopes required for core functionality into the optional category to make your app's install prompt appear lighter. If your app can't deliver its primary value without a scope, that scope must be required

The same rules that apply to required scopes also apply to optional scopes: they must relate to functionality we can test, and you should provide a clear reason for each one. Optional scopes intended for future, unimplemented functionality will not be approved.

### AI components[](https://docs.slack.dev#ai-components)

If your app allows Slack users to interact with generative AI technologies, here are some things to keep in mind when submitting:

- ✅
**DO**be transparent about the actions the app will take once added to a workspace. - ✅
**DO**add a disclaimer to your landing page and long description to let users know of the app's potential to generate inaccurate responses, summaries or other outputs if it uses a LLM. - ✅
**DO**disclose the following AI-related information in the relevant fields in the Security & Compliance section of your submission:- Model used if your app exposes Slack users to a LLM
- How long users' data is retained and how it is being used by the LLM
- LLM data tenancy
- LLM data residency

- 🚫
**DON'T**use Slack data to train LLMs. - 🚫
**DON'T**perform unexpected actions, e.g. apps should not join all public channels by default after installation. - 🚫
**DON'T**allow AI make consequential decisions without human review. 'Consequential' should be understood to mean any decision with legal, medical, or similarly significant effects e.g. an HR agent using AI to automatically approve or deny workplace accommodation requests with no human review. - 🚫
**DON'T**allow AI to explicitly predict or categorize users based on protected characteristics, in a manner that could result in harm e.g. using AI to predict a customer's religion from purchase history in order to exclude them from receiving certain financial services.

In addition to the above, if you’re requesting scopes that provide extensive access to workspace data or allow the bot to add itself to private conversations, your submission will be subject to an enhanced review, to reduce the risk of unexpected behavior. These scopes include:

`*:history`

,`files:read`

, and`canvases:read`

- user token
`groups:write`

,`groups:write.invites`

,`mpim:write`

`conversations.connect:write`

`admin.*`


### Agent or Assistant UI[](https://docs.slack.dev#ai-agent-or-assistant)

If your app has the Agent or Assistant messaging experience enabled, here are some things to keep in mind:

- ✅
**DO**add a disclaimer to your landing page and long description to let users know that a paid Slack plan is required to access the AI agent in the app container. You can also let users know that other features will still work on free Slack plans. - ✅
**DO**ensure that your app functions as expected on workspaces that are not on a Slack paid plan and don't have access to the AI agent in the app container. - ✅
**DO**limit the Assistant Overview to 25 words or less. This should concisely summarize the functionality of the AI agent. - ✅
**DO**respond with usage instructions when someone sends help in the “Chat” tab or in the AI agent container view. - ✅
**DO**respond with relevant and helpful error messages if something goes wrong. It will be useful if the error messages help guide users in drafting prompts which the app can provide contextually appropriate responses to. - ✅
**DO**ensure that a thread status is set after someone sends a message, so they know the app is formulating a response. - 🚫
**DON'T**store any Slack data you obtain. Store metadata instead and pull in data in real time if needed, i.e. zero-copy. - 🚫
**DON'T**perform unexpected actions, e.g. apps should not join all public channels by default after installation.

### The privacy model[](https://docs.slack.dev#privacy-model)

It is very important to understand Slack’s privacy model to ensure that your app doesn’t unintentionally circumvent or undermine how data is managed in Slack. In short: an app should not give people access to information/abilities that they would not otherwise have access to in Slack. Some examples:

- An app should not expose private channel information (e.g channel name) to anyone who is not a member of the channel in Slack
- An app should not expose messages/files to anyone who would not have access to them in Slack
- An app should not allow people to exercise restricted actions they would not normally have access to e.g create channels in a workspace where channel creation has been restricted

It is also worth making sure you understand how to comply with the above in shared channels where you may be dealing with external companies. Check out [this doc](https://docs.slack.dev/apis/slack-connect/) to find out more.

### User emails[](https://docs.slack.dev#emails)

If your app makes use of email addresses obtained via the Slack API for any reason, you must take special care. If you do need to contact users by email, make sure you get *explicit consent* from each customer to use any email addresses before contacting them. You can do this as part of the installation process (with an explicit opt-in option before installation), or as part of your app’s onboarding flow.

## Use case specific guidelines[](https://docs.slack.dev#use-case)

### Automation platform apps[](https://docs.slack.dev#automation-platform-apps)

If your app connects Slack to an automation platform (i.e a platform that allows people to build workflows, connecting different services together), here are some things to keep in mind before submitting:

- ✅
**DO**ensure that your app adheres to Slack’s[privacy model](https://docs.slack.dev#privacy-model)especially when it comes to passing restricted information (e.g private channel names) between different services via a workflow. - 🚫
**DON’T**expose the API token for your Slack app to end users. - 🚫
**DON’T**request user token`*:history`

and`files:read`

scopes for the collection of message and file data. - 🚫
**DON’T**allow your Slack app’s authorization to be shared between users of your service when user token scopes have been requested. - 🚫
**DON’T**facilitate the creation of workflows/automations that allow users of your service to circumvent Slack Marketplace requirements or any of Slack’s terms of service e.g export/backup of Slack message data, bulk deletion of Slack messages/files, direct access to the Slack API using your Slack app’s authorization.

In addition to the above, while one of the key benefits of automation platforms is their flexibility, it can also allow for the easy circumvention of free product restrictions. Because of this we require that you limit the installation of your app to Slack workspaces on our paid plans. To enable this you will need to request the `team.billing:read`

bot token scope, which will enable you to check the workspace plan post-authorization and revoke it if needed.

### Apps connecting MCP servers to the Slackbot MCP Client[](https://docs.slack.dev#mcp-apps)

### MCP apps[](https://docs.slack.dev#mcp-apps)

If your app connects an MCP server to the [Slackbot MCP client](https://docs.slack.dev/ai/slackbot-mcp-client), the Marketplace team will evaluate additional areas in addition to the standard review criteria above. You can view these additional requirements in our guide on [distributing apps with MCP servers on the Slack Marketplace](https://docs.slack.dev/ai/slackbot-mcp-client/distributing)

## Security[](https://docs.slack.dev#security)

When using Slack’s API, you should follow our [best practices for security](https://docs.slack.dev/concepts/security). In addition, we’ve detailed other security requirements for distribution in the Slack Marketplace below. Our team may also perform an advanced [security review](https://docs.slack.dev/slack-marketplace/marketplace-terms-conditions/slack-security-review) at any point after an app is submitted to the Slack Marketplace. Please note that your app may be blocked or removed from the Slack Marketplace if it doesn’t meet our security requirements.

### OAuth and tokens[](https://docs.slack.dev#oauth)

When building for the Slack Marketplace, you'll be working with credentials from Slack and API tokens granted through an OAuth flow. It’s important that you [handle these with care](https://docs.slack.dev/concepts/security).

Your app must store API tokens securely. They should never be logged, stored in client-side code and public repositories, or made accessible to end-users. When your app is no longer supported, these API tokens need to be invalidated by deleting your app from your app settings page.

To prevent [forgery attacks](https://tools.ietf.org/html/rfc6749#section-10.12), your app must use the `state parameter`

when requesting access to customer data during the [OAuth flow](https://docs.slack.dev/authentication/installing-with-oauth).

### TLS[](https://docs.slack.dev#tls)

Your app needs Transport Layer Security (TLS) to encrypt all traffic between clients and servers. As of [February 19, 2020](https://docs.slack.dev/changelog/2019-07-deprecate-early-tls-versions), your app must use TLS version 1.2 or greater to continue using Slack endpoints.

### Authenticating requests[](https://docs.slack.dev#requests)

Your app may have configured endpoints for certain interactions, including slash commands, actions, interactive messages, menus, and the Events API.

Before your server responds to a request, you must verify that any requests received at these endpoints are authentic by using [signed secrets or mutual TLS](https://docs.slack.dev/authentication/verifying-requests-from-slack). These methods should be used instead of verification tokens, an older form of request authentication which is now deprecated.

The signing secret should be protected like a password. If accidentally exposed, you can regenerate it from your app settings.

### Security incidents[](https://docs.slack.dev#incidents)

If you have any reason to believe that your app security has been compromised, contact our team via the [Slack Help Center](https://slack.com/help).

## Post-approval requirements[](https://docs.slack.dev#post)

Your app being approved is only the beginning! As a member of the Slack Marketplace there are certain ongoing requirements that you must meet to maintain a good experience for our shared customers.

### Maintaining your published app[](https://docs.slack.dev#maintain)

To provide everyone with the highest quality experience when using apps from the Slack Marketplace we have some expectations around your app's performance, maintenance, support, and security standards:

**Your app's listing is kept up to date.**Any changes to functionality, pricing, visual appearance, or any other updates should be accurately reflected in your app's listing.**You provide timely support to customers.**If we hear from customers that they’ve not received responses from their support requests, we will reach out to you. If we do not receive a prompt reply to our own messages to you, we may de-list your app.**You regularly update your app to ensure that it makes use of our newest platform security features.**We regularly add new security features to our API, so please make sure you’re using those that are applicable to your app. Stay up to date with those new features by subscribing to our[changelog](https://docs.slack.dev/changelog).**You keep your app contact details up to date and are responsive to messages from us.**We will occasionally need to get in touch with you with questions about your app, to resolve any issues, or in the case where your app is subject to security testing. Please make sure the developer and support contact details in your app submission are kept up to date so that we can contact you easily. Otherwise, you may miss important notices from us.**You must add a collaborator to your app.**Adding app collaborators ensures that multiple people can access your app’s configuration, in the event that the app creator leaves the[associated workspace](https://docs.slack.dev/app-management/distribution). Edit your app's collaborator list by going to your[app's settings dashboard](https://api.slack.com/apps)and clicking into the Collaborators page.**You must resubmit your app for review when you make**[substantial changes or updates](https://docs.slack.dev/slack-marketplace/distributing-your-app-in-the-slack-marketplace#updating)to the features, purpose or functionality of your app.**Your app is being actively used.**We want the Slack Marketplace to provide people with a choice of useful and used apps to help make their work days more productive. If your app is published in the Slack Marketplace but it is not being used, we will reach out to you to learn more about your plans for the app. If you do not plan to update your app, or people continue not to use your app, we will delist your app after communication with you.**Your app's functionality and customer experience matches or exceeds the quality of experience at submission, and you maintain your app’s performance.**

### Possible enforcement actions[](https://docs.slack.dev#enforcement)

In order to maintain the health of the Slack Marketplace and provide everyone with the best possible experience, there are circumstances in which we will contact you and possibly delist or take further action on your app.

We may contact you for response when:

- our
[expectations for published apps](https://docs.slack.dev#maintain)are not being met; - we hear about issues from our mutual users, including but not limited to: spammy app behavior, broken or unexpected functionality, poor support experiences, lack of responses to support requests;
- we see increased instances of your app being uninstalled;
- we see large numbers of errors for your app;
- the support page or privacy policy page links for the app are broken.

If we do not hear back from you after reaching out to you for any reason, we will reach out again while simultaneously delisting your app to protect users. If we hear back from you, and confirm that issues are resolved, we'll be able to re-list your app.

We may delist your app without prior notice (other than to inform you of that action) when:

- your app's landing page or installation flow are broken
- your app appears to be unmaintained or abandoned
- your app's functionality changes substantially without notice and without the app being resubmitted for review.

We reserve the right to revoke access and tokens for your app if we receive no response from you about security-related issues.

### Discontinuing your published app[](https://docs.slack.dev#discontinue)

All good things come to an end. If your app is no longer being actively maintained or developed, you should ensure you adequately sunset your app. This means:

- Removing it from the Slack Marketplace. You can remove your published app from the Slack Marketplace in the
**Published app**settings section of your app's settings dashboard. - Contacting the Slack Marketplace team
- Contacting your customers where appropriate
- Deleting and revoking any tokens your app generated

To find out more about the nuts and bolts of the Slack Marketplace submission and review process check out this [guide](https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide).
