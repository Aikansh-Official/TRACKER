import { httpServerHandler } from 'cloudflare:node';
import { createServer } from 'node:http';
import express from 'express';
import mongoose from 'mongoose';
import authRoutes from '../server/routes/auth.js';
import routineRoutes from '../server/routes/routines.js';
import taskRoutes from '../server/routes/tasks.js';
import dashboardRoutes from '../server/routes/dashboard.js';
import analyticsRoutes from '../server/routes/analytics.js';
import moodRoutes from '../server/routes/moods.js';
import productivityRoutes from '../server/routes/productivity.js';
import suggestionRoutes from '../server/routes/suggestions.js';
import syncRoutes from '../server/routes/sync.js';
import createStudyRouter from '../server/routes/study.js';

export async function startApi(env, { reserveAi } = {}) {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000, maxPoolSize: 3, minPoolSize: 0 });
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '200kb' }));
  app.get('/api/health', (_req, res) => res.json({ ok: true, database: 'connected', studyAiConfigured: Boolean(env.AI && env.STUDY_AI_MODEL) }));
  app.use('/api/auth', authRoutes);
  app.use('/api/routines', routineRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/moods', moodRoutes);
  app.use('/api/productivity', productivityRoutes);
  app.use('/api/suggestions', suggestionRoutes);
  app.use('/api/sync', syncRoutes);
  app.use('/api/study/subjects', createStudyRouter({
    enabled: env.AI_ENABLED,
    apiKey: env.OPENAI_API_KEY,
    model: env.AI_MODEL,
    cloudflareAi: env.AI,
    cloudflareModel: env.STUDY_AI_MODEL,
    reserveAi,
  }));
  app.use((_req, res) => res.status(404).json({ message: 'API route not found.' }));
  app.use((error, _req, res, _next) => {
    const status = mongoose.connection.readyState !== 1 ? 503 : error.status || (['ValidationError', 'CastError'].includes(error.name) ? 400 : 500);
    res.status(status).json({ message: status === 503 ? 'Account service is temporarily unavailable.' : status === 400 ? 'Please check your input.' : 'Something went wrong. Please try again.' });
  });
  // A new object incarnation gets its own handler without reusing a fixed port.
  return httpServerHandler(createServer(app));
}
