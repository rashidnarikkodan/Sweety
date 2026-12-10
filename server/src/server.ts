import { createApp } from './app.js';
import { connectDatabase } from './shared/config/db.config.js';
import { env } from './shared/config/env.js';

const app = createApp();

const server = await startServer()


// Function to start server including express, database etc
async function startServer() {
  await connectDatabase();
  return app.listen(env.PORT, () => {
    console.log(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });
}

// Funtion to shutdown the server in case of SIGINT or SIGTERM signals
const shutdown = (signal: string): void => {
  console.log(`${signal} received. Shutting down server...`);
  server.close((err) => {
    if (err) {
      console.error('Error while closing server:', err);
      process.exit(1);
    }
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
