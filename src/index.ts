import { app, registerSlackListeners, mcpClient } from './slack/client';
import { config } from './config';

async function main() {
  try {
    // Register Slack listeners
    await registerSlackListeners();

    // Start Bolt App
    await app.start();
    console.log(`⚡️ Chiebukuro Slack Agent is running in Socket Mode on port ${config.port}!`);

    // Graceful Shutdown
    const shutdown = async () => {
      console.log('Shutting down Slack Agent...');
      mcpClient.stop();
      await app.stop();
      console.log('Slack App stopped successfully.');
      process.exit(0);
    };


    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start Chiebukuro Slack Agent:', error);
    process.exit(1);
  }
}

main();
