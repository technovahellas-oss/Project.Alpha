import 'dotenv/config';
import app from './app';

function parsePort(value: string | undefined): number {
  const fallback = 4000;
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    console.warn(
      `Invalid PORT value "${value}". Falling back to port ${fallback}.`
    );
    return fallback;
  }

  return parsed;
}

const port = parsePort(process.env.PORT);

const server = app.listen(port, () => {
  console.log(`Project Alpha API running at http://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/api/v1/health`);
});

function shutdown(signal: string): void {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
