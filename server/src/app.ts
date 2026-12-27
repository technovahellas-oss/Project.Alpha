import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRoutes from './routes/health.routes';

interface HttpError extends Error {
  statusCode?: number;
  status?: number;
}

const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:3000'];

function getAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN;
  if (!raw || raw.trim() === '') {
    return DEFAULT_ALLOWED_ORIGINS;
  }

  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

const app = express();

// Security headers
app.use(helmet());

// Restrict CORS to explicitly configured frontend origins
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (e.g., curl, health probes) with no Origin header
      if (!origin) {
        callback(null, true);
        return;
      }

      const allowedOrigins = getAllowedOrigins();
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      const error: HttpError = new Error('Origin not allowed by CORS policy');
      error.statusCode = 403;
      callback(error);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Request body parsing with size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// API v1 routes
app.use('/api/v1', healthRoutes);

// 404 Not Found handler for unknown routes
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found',
  });
});

// Centralized error handler
app.use((err: HttpError, _req: Request, res: Response, _next: NextFunction) => {
  const isJsonSyntaxError =
    err instanceof SyntaxError &&
    err.status === 400 &&
    'body' in err;

  if (isJsonSyntaxError) {
    res.status(400).json({
      status: 'error',
      message: 'Invalid JSON payload',
    });
    return;
  }

  const statusCode =
    typeof err.statusCode === 'number' &&
    err.statusCode >= 400 &&
    err.statusCode < 600
      ? err.statusCode
      : 500;

  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(statusCode).json({
    status: 'error',
    message,
  });
});

export default app;
