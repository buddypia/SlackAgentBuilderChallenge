import http from 'http';
import WebSocket from 'ws';

export interface SlackRequest {
  path: string;
  body: any;
  headers: http.IncomingHttpHeaders;
}

export class MockSlackServer {
  private server: http.Server;
  private wss: WebSocket.Server;
  private port: number;
  private connections: WebSocket[] = [];
  public requests: SlackRequest[] = [];
  private requestCallbacks: ((req: SlackRequest) => void)[] = [];

  constructor(port = 3002) {
    this.port = port;
    this.server = http.createServer((req, res) => this.handleHttp(req, res));
    this.wss = new WebSocket.Server({ noServer: true });

    this.server.on('upgrade', (request, socket, head) => {
      this.wss.handleUpgrade(request, socket, head, (ws) => {
        this.wss.emit('connection', ws, request);
      });
    });

    this.wss.on('connection', (ws) => {
      this.connections.push(ws);
      
      // Send Hello payload immediately on connection
      ws.send(JSON.stringify({
        type: 'hello',
        num_connections: 1,
        debug_info: { host: 'localhost' },
        connection_info: { app_id: 'mock-app-id' }
      }));

      ws.on('message', (message) => {
        try {
          const parsed = JSON.parse(message.toString());
          this.requests.push({
            path: 'ws://message',
            body: parsed,
            headers: {}
          });
          this.triggerCallbacks({
            path: 'ws://message',
            body: parsed,
            headers: {}
          });
        } catch (e) {
          // ignore
        }
      });

      ws.on('close', () => {
        this.connections = this.connections.filter(c => c !== ws);
      });
    });
  }

  public start(): Promise<void> {
    return new Promise((resolve) => {
      this.server.listen(this.port, () => {
        resolve();
      });
    });
  }

  public stop(): Promise<void> {
    return new Promise((resolve) => {
      for (const ws of this.connections) {
        ws.close();
      }
      this.wss.close();
      this.server.close(() => {
        resolve();
      });
    });
  }

  public disconnectClients() {
    for (const ws of this.connections) {
      ws.close();
    }
  }

  public clear() {
    this.requests = [];
    this.requestCallbacks = [];
  }

  public sendEvent(envelopeId: string, payload: any) {
    const envelope = {
      envelope_id: envelopeId,
      type: 'events_api',
      accepts_response_payload: true,
      payload: {
        event: payload
      }
    };
    for (const ws of this.connections) {
      ws.send(JSON.stringify(envelope));
    }
  }

  public sendInteractive(envelopeId: string, payload: any) {
    const envelope = {
      envelope_id: envelopeId,
      type: 'interactive',
      accepts_response_payload: true,
      payload
    };
    for (const ws of this.connections) {
      ws.send(JSON.stringify(envelope));
    }
  }

  public waitForRequest(predicate: (req: SlackRequest) => boolean, timeout = 3000): Promise<SlackRequest> {
    return new Promise((resolve, reject) => {
      const existing = this.requests.find(predicate);
      if (existing) {
        return resolve(existing);
      }

      const timer = setTimeout(() => {
        this.requestCallbacks = this.requestCallbacks.filter(c => c !== callback);
        reject(new Error(`Timeout waiting for slack request`));
      }, timeout);

      const callback = (req: SlackRequest) => {
        if (predicate(req)) {
          clearTimeout(timer);
          this.requestCallbacks = this.requestCallbacks.filter(c => c !== callback);
          resolve(req);
        }
      };

      this.requestCallbacks.push(callback);
    });
  }

  private triggerCallbacks(req: SlackRequest) {
    for (const cb of this.requestCallbacks) {
      try {
        cb(req);
      } catch (e) {
        // ignore
      }
    }
  }

  private handleHttp(req: http.IncomingMessage, res: http.ServerResponse) {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });

    req.on('end', () => {
      let parsedBody: any = {};
      if (body) {
        if (req.headers['content-type']?.includes('application/json')) {
          try {
            parsedBody = JSON.parse(body);
          } catch (e) {}
        } else {
          const params = new URLSearchParams(body);
          for (const [key, value] of params.entries()) {
            parsedBody[key] = value;
          }
          if (typeof parsedBody.blocks === 'string') {
            try {
              parsedBody.blocks = JSON.parse(parsedBody.blocks);
            } catch (e) {}
          }
        }
      }

      const slackReq: SlackRequest = {
        path: req.url || '',
        body: parsedBody,
        headers: req.headers
      };

      if (!req.url?.startsWith('/test/')) {
        this.requests.push(slackReq);
        this.triggerCallbacks(slackReq);
      }

      const isRateLimit = (req.url === '/api/assistant.search.context' &&
        (parsedBody.action_token === 'rate-limit-token' ||
         req.headers['authorization']?.replace('Bearer ', '') === 'rate-limit-token')) ||
        (req.url === '/api/chat.postMessage' &&
         (parsedBody.channel === 'C_RATE_LIMIT_MSG' ||
          req.headers['authorization']?.replace('Bearer ', '') === 'rate-limit-token'));

      if (isRateLimit) {
        res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': '1' });
        res.end(JSON.stringify({
          ok: false,
          error: 'ratelimited'
        }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });

      if (req.url === '/test/send-event') {
        this.sendEvent(parsedBody.envelope_id || 'envelope-123', parsedBody.payload);
        res.end(JSON.stringify({ ok: true }));
      } else if (req.url === '/test/send-interactive') {
        this.sendInteractive(parsedBody.envelope_id || 'envelope-456', parsedBody.payload);
        res.end(JSON.stringify({ ok: true }));
      } else if (req.url === '/test/disconnect-ws') {
        this.disconnectClients();
        res.end(JSON.stringify({ ok: true }));
      } else if (req.url === '/test/requests') {
        res.end(JSON.stringify(this.requests));
      } else if (req.url === '/test/clear') {
        this.clear();
        res.end(JSON.stringify({ ok: true }));
      } else if (req.url === '/api/apps.connections.open') {
        res.end(JSON.stringify({
          ok: true,
          url: `ws://localhost:${this.port}/websocket`
        }));
      } else if (req.url === '/api/assistant.search.context') {
        const token = parsedBody.action_token || req.headers['authorization']?.replace('Bearer ', '');
        if (token === 'expired-token') {
          res.end(JSON.stringify({
            ok: false,
            error: 'expired_token'
          }));
        } else if (token === 'network-fail-token') {
          res.destroy();
          return;
        } else if (token === 'empty-token') {
          res.end(JSON.stringify({
            ok: true,
            context: {
              messages: [],
              files: []
            }
          }));
        } else if (token === 'large-rts-token') {
          res.end(JSON.stringify({
            ok: true,
            context: {
              messages: Array.from({ length: 5 }, (_, i) => ({
                id: `msg-large-${i}`,
                text: 'A'.repeat(500),
                user: `U_USER_${i}`,
                ts: `1700000000.000${i}00`,
                channel: 'C_PROJECT'
              })),
              files: []
            }
          }));
        } else {
          res.end(JSON.stringify({
            ok: true,
            context: {
              messages: [
                {
                  id: 'msg-1',
                  text: 'Jason: We should talk about Q3 report targets next week.',
                  user: 'U_JASON',
                  ts: '1700000000.000100',
                  channel: 'C_PROJECT'
                },
                {
                  id: 'msg-2',
                  text: 'Let\'s finalize the Q3 goals.',
                  user: 'U_BOB',
                  ts: '1700000010.000200',
                  channel: 'C_PROJECT'
                }
              ],
              files: [
                {
                  id: 'file-1',
                  name: 'q3_planning.pdf',
                  url_private: 'http://localhost:3002/files/q3_planning.pdf'
                }
              ]
            }
          }));
        }
      } else {
        res.end(JSON.stringify({
          ok: true,
          channel: parsedBody.channel,
          ts: '1700000000.000000',
          message: {
            text: parsedBody.text,
            blocks: parsedBody.blocks
          }
        }));
      }
    });
  }
}
