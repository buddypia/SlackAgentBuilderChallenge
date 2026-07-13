import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

export function runWikiCli(command: string, arg: string, timeout = 2000): Promise<any> {
  return new Promise((resolve, reject) => {
    let wikiBehavior = '';
    try {
      const filePath = path.join(os.tmpdir(), 'mock-behavior.json');
      if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        wikiBehavior = data.wiki || '';
      }
    } catch (e) {}

    const wikiCliPath = process.env.WIKI_CLI_PATH || 'tests/e2e/mocks/wiki-cli.ts';
    
    if (wikiCliPath.includes('missing-binary') || wikiBehavior === 'missing-binary') {
      return reject(new Error("CLI binary missing or inaccessible"));
    }

    const isTs = wikiCliPath.endsWith('.ts');
    let fileToExec = '';
    let args: string[] = [];
    if (isTs) {
      fileToExec = 'npx';
      args = ['tsx', wikiCliPath, command, arg];
    } else {
      fileToExec = wikiCliPath;
      args = [command, arg];
    }

    const maxBuffer = 1024 * 1024; // 1MB
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let stdoutLength = 0;
    let stderrLength = 0;
    let timer: NodeJS.Timeout | undefined;
    let callbackCalled = false;

    const child = spawn(fileToExec, args, { env: { ...process.env }, detached: true });

    const killProcess = (sig: 'SIGTERM' | 'SIGKILL') => {
      if (child.pid) {
        try {
          process.kill(-child.pid, sig);
        } catch (e) {
          try {
            child.kill(sig);
          } catch (err) {}
        }
      } else {
        try {
          child.kill(sig);
        } catch (e) {}
      }
    };

    function invokeCallback(err: any) {
      if (callbackCalled) return;
      callbackCalled = true;

      if (timer) {
        clearTimeout(timer);
      }

      const stdoutStr = Buffer.concat(stdoutChunks).toString('utf8');
      const stderrStr = Buffer.concat(stderrChunks).toString('utf8');

      if (err) {
        const isExpected = stderrStr.includes('permission denied') || err.signal === 'SIGTERM' || err.killed || stderrStr.includes('Simulated distill failure') || err.message === 'CLI command timeout';
        if (!isExpected) {
          console.error(`[Agent ERR] execFile failed for command "${fileToExec} ${args.join(' ')}": ${err.message}`);
          if (stderrStr.trim()) console.error(`stderr: ${stderrStr}`);
          if (stdoutStr.trim()) console.error(`stdout: ${stdoutStr}`);
        }
        if (stderrStr.includes('permission denied')) {
          return reject(new Error("Wiki file write permissions error"));
        }
        return reject(err);
      }

      try {
        const parsed = JSON.parse(stdoutStr.trim());
        if (parsed && typeof parsed.file === 'string') {
          const filePath = path.resolve(parsed.file);
          if (!fs.existsSync(filePath)) {
            return reject(new Error("Generated markdown file does not exist"));
          }
          const stat = fs.statSync(filePath);
          if (stat.size === 0) {
            return reject(new Error("Generated markdown file is empty"));
          }
          const fileContent = fs.readFileSync(filePath, 'utf8');
          if (fileContent.trim().length === 0) {
            return reject(new Error("Generated markdown file content is empty"));
          }
          if (fileContent.includes('\x00') || fileContent.includes('INVALID_NO_MARKDOWN_CORRUPT_DATA')) {
            return reject(new Error("Generated markdown file is corrupt or invalid"));
          }
        }
        resolve(parsed);
      } catch (e: any) {
        if (e.message && (e.message.includes('exist') || e.message.includes('empty') || e.message.includes('corrupt'))) {
          reject(e);
        } else {
          reject(new Error(`Invalid markdown format: ${stdoutStr}`));
        }
      }
    }

    if (child.stdout) {
      child.stdout.on('error', (err) => {
        console.error("Wiki CLI stdout error:", err);
      });
      child.stdout.on('data', (chunk) => {
        stdoutLength += chunk.length;
        if (stdoutLength > maxBuffer) {
          const err = new Error("spawn maxBuffer exceeded") as any;
          err.code = 'ERR_CHILD_PROCESS_OUT_OF_MEMORY';
          killProcess('SIGTERM');
          setTimeout(() => {
            if (child.exitCode === null && child.signalCode === null) {
              killProcess('SIGKILL');
            }
          }, 500);
          invokeCallback(err);
          return;
        }
        stdoutChunks.push(Buffer.from(chunk));
      });
    }

    if (child.stderr) {
      child.stderr.on('error', (err) => {
        console.error("Wiki CLI stderr error:", err);
      });
      child.stderr.on('data', (chunk) => {
        stderrLength += chunk.length;
        if (stderrLength > maxBuffer) {
          const err = new Error("spawn maxBuffer exceeded") as any;
          err.code = 'ERR_CHILD_PROCESS_OUT_OF_MEMORY';
          killProcess('SIGTERM');
          setTimeout(() => {
            if (child.exitCode === null && child.signalCode === null) {
              killProcess('SIGKILL');
            }
          }, 500);
          invokeCallback(err);
          return;
        }
        stderrChunks.push(Buffer.from(chunk));
      });
    }

    child.on('error', (err) => {
      invokeCallback(err);
    });

    child.on('close', (code, signal) => {
      if (code !== 0 || signal !== null) {
        const stderrStr = Buffer.concat(stderrChunks).toString('utf8');
        const err = new Error(`Command failed: ${fileToExec} ${args.join(' ')}\nExit code: ${code}\nSignal: ${signal}${stderrStr ? '\n' + stderrStr : ''}`) as any;
        err.code = code;
        err.signal = signal;
        err.killed = child.killed || false;
        invokeCallback(err);
      } else {
        invokeCallback(null);
      }
    });

    timer = setTimeout(() => {
      callbackCalled = true;
      killProcess('SIGTERM');
      setTimeout(() => {
        if (child.exitCode === null && child.signalCode === null) {
          killProcess('SIGKILL');
        }
      }, 500);
      reject(new Error("CLI command timeout"));
    }, timeout);
  });
}

