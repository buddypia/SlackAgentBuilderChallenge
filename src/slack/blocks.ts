import { Block, KnownBlock } from '@slack/types';

/**
 * Returns the Block Kit layout for the Chiebukuro Agent onboarding guide.
 */
export function getOnboardingBlocks(userId: string): (Block | KnownBlock)[] {
  return [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: '👋 Welcome to Chiebukuro Agent (知恵袋エージェント)',
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `Hello <@${userId}>! I am your autonomous, context-aware agent. I orchestrate between Slack, your **ContextGraph** (Neo4j), and your **LLM Wiki**.\n\nHere is how you can interact with me:`,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `🔍 *Search & Query*\nAsk me questions like:\n• \`@Chiebukuro Agent "Jason과 Q3 보고에 대해 나눈 대화가 어딨지?"\`\nI will retrieve context using the Real-Time Search (RTS) API and match it against the ContextGraph and LLM Wiki.`,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `🔒 *Zero-Data Copy Guardrail*\nI strictly adhere to the zero-data copy rule. Slack conversation context is kept in short-term memory and *never* saved to disk or Neo4j without your explicit approval.`,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `⚡ *Human-in-the-Loop Buttons*\nMy responses will feature interactive buttons like \`[Save to Wiki]\` and \`[Ingest to Graph]\` to put you in control of what gets persisted.`,
      },
    },
    {
      type: 'divider',
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: '💡 *Tip:* You can also DM me directly without using the `@Chiebukuro Agent` mention.',
        },
      ],
    },
  ];
}

export function renderGraphPath(pathTrace: string): string {
  if (!pathTrace) return "No relationship paths found.";
  const visited = new Set<string>();
  const nodes = pathTrace.match(/\[[^\]]+\]/g) || [];
  for (const node of nodes) {
    if (visited.has(node)) {
      return `[Cycle detected to: ${node}]`;
    }
    visited.add(node);
  }
  return pathTrace;
}

export function safeSerializeValue(text: string, threadTs: string): string {
  const basePayload = { text, thread_ts: threadTs };
  const baseJson = JSON.stringify(basePayload);
  if (baseJson.length <= 1990) {
    return baseJson;
  }

  let low = 0;
  let high = text.length;
  let best = "";

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidateText = text.slice(0, mid) + "...[truncated]";
    const candidateJson = JSON.stringify({ text: candidateText, thread_ts: threadTs });
    
    if (candidateJson.length <= 1990) {
      best = candidateJson;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return best || JSON.stringify({ text: "...[truncated]", thread_ts: threadTs });
}

export function safeSerializeWikiValue(url: string, threadTs: string, isExpired: boolean): string {
  const basePayload = { url, thread_ts: threadTs, isExpired };
  const baseJson = JSON.stringify(basePayload);
  if (baseJson.length <= 1990) {
    return baseJson;
  }

  let low = 0;
  let high = url.length;
  let best = "";

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidateUrl = url.slice(0, mid) + "...[truncated]";
    const candidateJson = JSON.stringify({ url: candidateUrl, thread_ts: threadTs, isExpired });
    
    if (candidateJson.length <= 1990) {
      best = candidateJson;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return best || JSON.stringify({ url: "...[truncated]", thread_ts: threadTs, isExpired });
}

export function getSearchResultsBlocks(text: string, context: any, pathTrace: string, threadTs: string): any[] {
  let renderedPath = renderGraphPath(pathTrace);
  if (context?.files && context.files.length > 0) {
    const file = context.files[0];
    if (file.name && file.url_private) {
      const escapedUrl = file.url_private.replace(/&/g, '&amp;');
      const slackLink = `<${escapedUrl}|${file.name}>`;
      renderedPath = renderedPath.replace(file.name, slackLink);
    }
  }
  const messages = context.messages || [];
  
  return [
    {
      type: 'carousel',
      cards: [
        {
          type: 'card',
          card: {
            title: { type: 'plain_text', text: 'Search Match Context' },
            subtitle: { type: 'mrkdwn', text: 'distilled details' },
            body: { type: 'mrkdwn', text: `Search Query: "${text}"` }
          }
        }
      ]
    },
    {
      type: 'data_table',
      columns: [
        { header: 'User', key: 'user' },
        { header: 'Message', key: 'text' }
      ],
      rows: messages.slice(0, 5).map((m: any) => ({
        user: m.user || 'Unknown',
        text: m.text || ''
      }))
    },
    {
      type: 'alert',
      alert: {
        level: 'info',
        text: {
          type: 'mrkdwn',
          text: `*Graph Thinking Path:* \`${renderedPath}\``
        }
      }
    },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: 'Save to Wiki' },
          action_id: 'save_to_wiki',
          value: safeSerializeWikiValue(context.files?.[0]?.url_private || 'http://mock-file-url', threadTs, text.includes('expired_state'))
        },
        {
          type: 'button',
          text: { type: 'plain_text', text: 'Ingest to Graph' },
          action_id: 'ingest_to_graph',
          value: JSON.stringify({ thread_ts: threadTs })
        }
      ]
    }
  ];
}

export function transformToStandardBlocks(blocks: any[], queryText: string, context: any): any[] {
  const messages = context?.messages || [];
  const files = context?.files || [];
  
  // Find the thinking path from the custom alert block
  const alertBlock = blocks.find(b => b.type === 'alert');
  const pathText = alertBlock?.alert?.text?.text || "No relationship paths found.";
  
  // Find the actions block (buttons)
  const actionsBlock = blocks.find(b => b.type === 'actions');

  return [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*🔍 Search Results for:* "${queryText}"`
      }
    },
    {
      type: 'divider'
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*💬 Matching Conversations:*\n` + 
          (messages.length > 0 
            ? messages.slice(0, 5).map((m: any) => `• *<@${m.user || 'User'}>*: ${m.text || ''}`).join('\n')
            : "_No matching conversation history._")
      }
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*📂 Attached Files:*\n` + 
          (files.length > 0
            ? files.map((f: any) => `• <${f.url_private}|${f.name || 'document'}>`).join('\n')
            : "_No files attached._")
      }
    },
    {
      type: 'divider'
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `💡 *Graph Tracing Thinking Path:*\n${pathText}`
      }
    },
    ...(actionsBlock ? [actionsBlock] : [])
  ];
}


