import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { authGuard } from '../../modules/auth/services/jwt';
import { db } from '../database/db';

interface InvoiceRecord {
    id: string;
    user_id: string;
    request_status: string;
    balance?: string;
    amount?: string;
    created_at: string;
    updated_at: string;
    [key: string]: any;
}

interface StatsResult {
    totalInvoices: number;
    totalIncome: number;
    pendingPayments: number;
    paidInvoices: number;
}

class WebSocketService {
    private io: SocketIOServer;
    private userSockets: Map<string, Socket> = new Map();

    constructor(httpServer: HTTPServer) {
        this.io = new SocketIOServer(httpServer, {
            cors: {
                origin: process.env.FRONTEND_URL || "http://localhost:3001",
                methods: ["GET", "POST"],
                credentials: true
            }
        });

        this.setupEventHandlers();
        console.log('🔄 WebSocket service initialized');
    }

    private setupEventHandlers() {
        this.io.on('connection', (socket: Socket) => {
            console.log(`📡 Client connected: ${socket.id}`);

            // Authentication
            socket.on('authenticate', async (token: string) => {
                try {
                    // Verify JWT token
                    const decoded = await this.verifyToken(token);
                    if (decoded) {
                        socket.data.userId = decoded.sub;
                        socket.data.authenticated = true;
                        this.userSockets.set(decoded.sub, socket);

                        socket.emit('authenticated', { success: true, userId: decoded.sub });
                        console.log(`✅ User authenticated: ${decoded.sub}`);

                        // Join user-specific room
                        socket.join(`user:${decoded.sub}`);

                        // Send initial dashboard data
                        this.sendDashboardUpdate(decoded.sub);
                    }
                } catch (error) {
                    console.error('❌ Authentication failed:', error);
                    socket.emit('authentication_failed', { error: 'Invalid token' });
                }
            });

            // Subscribe to invoice updates
            socket.on('subscribe_invoice', (requestId: string) => {
                if (socket.data.authenticated) {
                    socket.join(`invoice:${requestId}`);
                    console.log(`📋 User ${socket.data.userId} subscribed to invoice ${requestId}`);
                }
            });

            // Unsubscribe from invoice updates
            socket.on('unsubscribe_invoice', (requestId: string) => {
                socket.leave(`invoice:${requestId}`);
                console.log(`📋 User unsubscribed from invoice ${requestId}`);
            });

            // Handle disconnect
            socket.on('disconnect', () => {
                console.log(`📡 Client disconnected: ${socket.id}`);
                if (socket.data.userId) {
                    this.userSockets.delete(socket.data.userId);
                }
            });

            // Ping/pong for connection health
            socket.on('ping', () => {
                socket.emit('pong', { timestamp: Date.now() });
            });
        });
    }

    private async verifyToken(token: string): Promise<any> {
        // Import jwt dynamically to avoid circular dependency
        const jwt = require('jsonwebtoken');
        const { env } = require('../../config/env');

        return new Promise((resolve, reject) => {
            jwt.verify(token, env.JWT_SECRET, (err: any, decoded: any) => {
                if (err) reject(err);
                else resolve(decoded);
            });
        });
    }

    // Broadcast payment status updates
    public broadcastPaymentUpdate(requestId: string, updateData: {
        status: string;
        txHash?: string;
        amount?: string;
        timestamp?: number;
    }) {
        console.log(`📡 Broadcasting payment update for ${requestId}:`, updateData);

        this.io.to(`invoice:${requestId}`).emit('payment_status_updated', {
            requestId,
            ...updateData,
            timestamp: updateData.timestamp || Date.now()
        });
    }

    // Broadcast invoice status updates
    public broadcastInvoiceUpdate(userId: string, invoiceData: any) {
        console.log(`📋 Broadcasting invoice update to user ${userId}`);

        this.io.to(`user:${userId}`).emit('invoice_updated', {
            invoice: invoiceData,
            timestamp: Date.now()
        });

        // Also send dashboard update
        this.sendDashboardUpdate(userId);
    }

    // Send dashboard data updates
    public async sendDashboardUpdate(userId: string) {
        try {
            const invoices = db.prepare('SELECT * FROM invoices WHERE user_id = ? ORDER BY created_at DESC').all(userId) as InvoiceRecord[];

            const stats: StatsResult = invoices.reduce((acc: StatsResult, invoice: InvoiceRecord) => {
                acc.totalInvoices++;
                const amount = parseFloat(invoice.balance || invoice.amount || '0');

                if (invoice.request_status === 'paid') {
                    acc.paidInvoices++;
                    acc.totalIncome += amount;
                } else if (invoice.request_status === 'pending') {
                    acc.pendingPayments++;
                }

                return acc;
            }, {
                totalInvoices: 0,
                totalIncome: 0,
                pendingPayments: 0,
                paidInvoices: 0
            });

            this.io.to(`user:${userId}`).emit('dashboard_updated', {
                stats,
                recentInvoices: invoices.slice(0, 5),
                timestamp: Date.now()
            });

        } catch (error) {
            console.error('❌ Failed to send dashboard update:', error);
        }
    }

    // Broadcast system notifications
    public broadcastNotification(userId: string, notification: {
        type: 'success' | 'error' | 'info' | 'warning';
        title: string;
        message: string;
        duration?: number;
    }) {
        this.io.to(`user:${userId}`).emit('notification', {
            ...notification,
            timestamp: Date.now(),
            id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        });
    }

    // Get connected users count
    public getConnectedUsersCount(): number {
        return this.userSockets.size;
    }

    // Get socket for specific user
    public getUserSocket(userId: string): Socket | undefined {
        return this.userSockets.get(userId);
    }

    // Broadcast to all authenticated users
    public broadcastToAll(event: string, data: any) {
        this.io.emit(event, {
            ...data,
            timestamp: Date.now()
        });
    }

    // Health check
    public getHealthStatus() {
        return {
            connected: true,
            connectedUsers: this.userSockets.size,
            uptime: process.uptime(),
            timestamp: Date.now()
        };
    }
}

// Singleton instance
let webSocketService: WebSocketService | null = null;

export const initializeWebSocket = (httpServer: HTTPServer): WebSocketService => {
    if (!webSocketService) {
        webSocketService = new WebSocketService(httpServer);
    }
    return webSocketService;
};

export const getWebSocketService = (): WebSocketService | null => {
    return webSocketService;
};

export default WebSocketService; 