import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import swaggerUi from 'swagger-ui-express';

import { connectDB } from './config/db.js';
import { swaggerSpec } from './config/swagger.js';
import authRoutes from './routes/authRoutes.js';
import oauthRoutes from './routes/oauthRoutes.js';
import snippetRoutes from './routes/snippetRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { setupCollabSocket } from './sockets/collabSocket.js';
import { setActivityIO } from './services/activityService.js';
import passport from 'passport';
import { initPassport } from './config/passport.js';

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';
const ALLOWED_ORIGINS =
  process.env.NODE_ENV === 'production'
    ? [CLIENT_URL]
    : Array.from(new Set([CLIENT_URL, 'http://localhost:3000', 'http://127.0.0.1:3000']));

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));

// Register passport strategies NOW — dotenv.config() has already run above
initPassport();
app.use(passport.initialize());

// Rate limiting
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 150 }));

// Swagger docs
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/auth', oauthRoutes);
app.use('/api/snippets', snippetRoutes);
app.use('/api/snippets', commentRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/notifications', notificationRoutes);

// Socket.IO
const io = new Server(server, {
  cors: { origin: ALLOWED_ORIGINS, credentials: true },
});
setupCollabSocket(io);
setActivityIO(io);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`\n🚀 CodeCollab Backend running on http://localhost:${PORT}`);
      console.log(`📚 Swagger Docs: http://localhost:${PORT}/api/docs\n`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
