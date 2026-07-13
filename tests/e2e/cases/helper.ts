import fs from 'fs';
import os from 'os';
import path from 'path';

export const SLACK_MOCK_URL = 'http://localhost:3002';

export function setMockBehavior(behaviors: { mcp?: string; wiki?: string }) {
  const filePath = path.join(os.tmpdir(), 'mock-behavior.json');
  fs.writeFileSync(filePath, JSON.stringify(behaviors));
}

export function clearMockBehavior() {
  const filePath = path.join(os.tmpdir(), 'mock-behavior.json');
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (e) {}
  }
}

export async function clearSlackRequests() {
  await fetch(`${SLACK_MOCK_URL}/test/clear`, { method: 'POST' });
}

export async function disconnectSlackClients() {
  await fetch(`${SLACK_MOCK_URL}/test/disconnect-ws`, { method: 'POST' });
}

export async function getSlackRequests(): Promise<any[]> {
  const res = await fetch(`${SLACK_MOCK_URL}/test/requests`);
  return res.json();
}

export async function sendSlackEvent(payload: any, envelopeId = 'env-123') {
  await fetch(`${SLACK_MOCK_URL}/test/send-event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ envelope_id: envelopeId, payload })
  });
}

export async function sendSlackInteractive(payload: any, envelopeId = 'env-456') {
  await fetch(`${SLACK_MOCK_URL}/test/send-interactive`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ envelope_id: envelopeId, payload })
  });
}

export async function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function waitForRequest(predicate: (req: any) => boolean, maxRetries = 30, interval = 100): Promise<any> {
  for (let i = 0; i < maxRetries; i++) {
    const requests = await getSlackRequests();
    const found = requests.find(predicate);
    if (found) {
      return found;
    }
    await wait(interval);
  }
  throw new Error("Timeout waiting for captured Slack request");
}
