import { Router, type Request, type Response } from 'express';

const router = Router();

/**
 * GET /api/v1/health
 * Lightweight health check confirming that the Express API is running.
 */
router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'project-alpha-api',
    environment: process.env.NODE_ENV ?? 'development',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

export default router;
