import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import dotenv from 'dotenv';
import path from "path";

import { ensureMigrations } from './infra/database/db';
import { env } from './config/env';
import { authRouter } from './modules/auth/routes/auth.routes';
import { usersRouter } from './modules/users/routes/users.routes';
import { profileRouter } from './modules/users/routes/profile.routes';
import { walletRouter } from './modules/users/routes/wallet.routes';
import { invoicesRouter } from './modules/billing/routes/invoices.routes';
import { paymentsRouter } from './modules/billing/routes/payments.routes';
import { errorHandler } from './utils/error';
import { startReconcileWorker } from './workers/payments/reconcile.worker';
import { initializeWebSocket } from './infra/realtime/websocket.service';



dotenv.config({ path: path.resolve(__dirname, "../.env") });


async function bootstrap() {
    await ensureMigrations();

    const app = express();

    // Enable trust proxy for x-forwarded-* headers (Vercel, Cloudflare, ngrok, etc.)
    if (process.env.TRUST_PROXY === '1') {
        app.set('trust proxy', true);
    }

    // Create HTTP server for WebSocket integration
    const httpServer = createServer(app);

    app.use(helmet());
    app.use(cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        credentials: true
    }));


    // Rate limiting
    const limiter = rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 100, // limit each IP to 100 requests per windowMs
        message: 'Too many requests from this IP, please try again later.',
        standardHeaders: true,
        legacyHeaders: false
    });
    app.use(limiter);

    app.use(express.json());
    app.use(morgan('dev'));

    // Health check with WebSocket status
    app.get('/healthz', (_req, res) => {
        const webSocketService = require('./infra/realtime/websocket.service').getWebSocketService();
        res.json({
            ok: true,
            websocket: webSocketService ? webSocketService.getHealthStatus() : { connected: false }
        });
    });

    // API routes
    app.use('/auth', authRouter);
    app.use('/users', usersRouter);
    app.use('/profile', profileRouter);
    app.use('/wallet', walletRouter);
    app.use('/invoices', invoicesRouter);
    app.use('/payments', paymentsRouter);

    app.use(errorHandler);


    // Initialize WebSocket service
    const webSocketService = initializeWebSocket(httpServer);
    console.log('🔄 WebSocket service initialized');

    // Start the HTTP server with WebSocket support
    const server = httpServer.listen(env.PORT, () => {
        console.log(`🚀 Server running on port ${env.PORT}`);
        console.log(`📊 Health check available at http://localhost:${env.PORT}/healthz`);
        console.log(`📡 WebSocket server ready for real-time updates`);
    });

    // Start background workers
    // startReconcileWorker();

    // Graceful shutdown
    process.on('SIGTERM', () => {
        console.log('🛑 SIGTERM received, shutting down gracefully');
        server.close(() => {
            console.log('✅ Server closed');
            process.exit(0);
        });
    });

    return { server, webSocketService };
}

if (require.main === module) {
    bootstrap().catch(error => {
        console.error('Failed to start server:', error);
        process.exit(1);
    });
}

export default bootstrap; 