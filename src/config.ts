import dotenv from 'dotenv';
dotenv.config();

export interface AppConfig {
  botToken: string;
  appToken: string;
  port: number;
}

export const config: AppConfig = {
  botToken: process.env.SLACK_BOT_TOKEN || '',
  appToken: process.env.SLACK_APP_TOKEN || '',
  port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
};

if (!config.botToken) {
  console.error('ERROR: SLACK_BOT_TOKEN environment variable is not defined.');
  process.exit(1);
}

if (!config.appToken) {
  console.error('ERROR: SLACK_APP_TOKEN environment variable is not defined.');
  process.exit(1);
}
