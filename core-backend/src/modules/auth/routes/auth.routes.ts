import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { SiweMessage } from 'siwe';
import { db } from '../../../infra/database/db';
import { cuid } from '../../../utils/ids';
import { signJwt, authGuard } from '../services/jwt';
import {
    createManagedWallet,
    verifyWalletSignature,
    connectWalletToUser,
    getUserWalletInfo,
    getExpectedDomain
} from '../../../infra/blockchain/wallet';
import { nonceStore } from '../services/nonce';


export const authRouter = Router();


// Schemas for dual auth
const emailRegisterSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    creatorType: z.string().optional()
});

const walletRegisterSchema = z.object({
    walletAddress: z.string(),
    signature: z.string(),
    message: z.string(),
    creatorType: z.string().optional()
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string()
});

const walletLoginSchema = z.object({
    walletAddress: z.string(),
    signature: z.string(),
    message: z.string()
});

const refreshSchema = z.object({ refreshToken: z.string() });
const connectWalletSchema = z.object({
    walletAddress: z.string(),
    signature: z.string(),
    message: z.string(),
    chainId: z.number().optional().default(1)
});


// Helper function to create refresh token
function createRefreshToken(userId: string) {
    const token = cuid();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days
    const id = cuid();

    db.prepare(`INSERT INTO refresh_tokens (id, user_id, token, expires_at) 
                VALUES (?, ?, ?, ?)`)
        .run(id, userId, token, expiresAt);

    return { token, expiresAt };
}

// Helper function to revoke refresh token
function revokeRefreshToken(token: string) {
    db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(token);
}


// EMAIL REGISTRATION (Non-Web3 Users)
authRouter.post('/register', async (req, res) => {
    try {
        console.log('Starting email registration...', req.body);

        const parsed = emailRegisterSchema.safeParse(req.body);
        if (!parsed.success) {
            console.log('Schema validation failed:', parsed.error);
            return res.status(400).json(parsed.error.flatten());
        }

        const { email, password, creatorType } = parsed.data;
        console.log('Parsed data:', { email, creatorType });

        // Check if email already exists
        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (existing) {
            console.log('Email already exists:', email);
            return res.status(409).json({ error: 'Email already in use' });
        }

        // Create user
        const hash = bcrypt.hashSync(password, 10);
        const userId = cuid();
        console.log('Created user ID and hash:', userId);

        // Insert user first (without managed_wallet_id)
        console.log('Inserting user into database...');
        const insertUser = db.prepare(`INSERT INTO users (id, email, password_hash, role, auth_type, creator_type) 
                    VALUES (?, ?, ?, 'USER', 'email', ?)`);
        insertUser.run(userId, email, hash, creatorType || null);
        console.log('User inserted successfully');

        // Create managed wallet for non-Web3 user (now that user exists)
        console.log('Creating managed wallet...');
        const { walletAddress, managedWalletId } = createManagedWallet(userId);
        console.log('Managed wallet created:', { walletAddress, managedWalletId });

        // Update user with managed wallet ID
        console.log('Updating user with managed wallet ID...');
        db.prepare('UPDATE users SET managed_wallet_id = ? WHERE id = ?')
            .run(managedWalletId, userId);
        console.log('User updated with managed wallet ID');

        const token = signJwt({ sub: userId, role: 'USER' });
        const refreshToken = createRefreshToken(userId);
        console.log('Tokens created');

        res.json({
            token,
            refreshToken: refreshToken.token,
            refreshExpiresAt: refreshToken.expiresAt,
            user: {
                id: userId,
                email,
                authType: 'email',
                managedWallet: walletAddress,
                creatorType
            }
        });
    } catch (error) {
        console.error('Email registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});


// WALLET REGISTRATION (Web3 Users)
authRouter.post('/register-wallet', async (req, res) => {
    try {
        const parsed = walletRegisterSchema.safeParse(req.body);
        if (!parsed.success) return res.status(400).json(parsed.error.flatten());

        const { walletAddress, signature, message, creatorType } = parsed.data;

        // Parse SIWE message to get nonce
        const siweMessage = new SiweMessage(message);

        // Validate and consume nonce
        if (!nonceStore.validateAndConsume(siweMessage.nonce)) {
            return res.status(401).json({ error: 'Invalid or expired nonce' });
        }

        // Get expected domain from request
        const expectedDomain = getExpectedDomain(req);

        // Verify wallet signature with dynamic domain
        const isValidSignature = await verifyWalletSignature(walletAddress, signature, message, expectedDomain);
        if (!isValidSignature) {
            return res.status(401).json({ error: 'Invalid wallet signature' });
        }

        // Check if wallet already registered
        const existing = db.prepare('SELECT id FROM users WHERE wallet_address = ?').get(walletAddress);
        if (existing) return res.status(409).json({ error: 'Wallet already registered' });

        // Create Web3 user  
        const userId = cuid();
        // Use a placeholder email for wallet users since email is still required

        const placeholderEmail = `${userId.substring(0, 4)}@gmail.com`;
        db.prepare(`INSERT INTO users (id, email, password_hash, role, auth_type, wallet_address, web3_verified, creator_type) 
                    VALUES (?, ?, '', 'USER', 'wallet', ?, 1, ?)`)
            .run(userId, placeholderEmail, walletAddress, creatorType || null);

        // Create wallet connection record
        connectWalletToUser(userId, walletAddress, 1);

        const token = signJwt({ sub: userId, role: 'USER' });
        const refreshToken = createRefreshToken(userId);

        res.json({
            token,
            refreshToken: refreshToken.token,
            refreshExpiresAt: refreshToken.expiresAt,
            user: {
                id: userId,
                authType: 'wallet',
                walletAddress,
                web3Verified: true,
                creatorType
            }
        });
    } catch (error) {
        console.error('Wallet registration error:', error);
        res.status(500).json({ error: 'Wallet registration failed' });
    }
});


// EMAIL LOGIN
authRouter.post('/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error.flatten());


    const { email, password } = parsed.data;
    const user = db.prepare(`SELECT id, password_hash, role, auth_type, wallet_address, managed_wallet_id, creator_type 
                            FROM users WHERE email = ?`).get(email) as any;

    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signJwt({ sub: user.id, role: user.role ?? 'USER' });
    const refreshToken = createRefreshToken(user.id);

    res.json({
        token,
        refreshToken: refreshToken.token,
        refreshExpiresAt: refreshToken.expiresAt,
        user: {
            id: user.id,
            email,
            authType: user.auth_type,
            walletAddress: user.wallet_address,
            managedWalletId: user.managed_wallet_id,
            creatorType: user.creator_type
        }
    });
});


// WALLET LOGIN
authRouter.post('/wallet-login', async (req, res) => {
    try {
        const parsed = walletLoginSchema.safeParse(req.body);
        if (!parsed.success) return res.status(400).json(parsed.error.flatten());

        const { walletAddress, signature, message } = parsed.data;

        // Parse SIWE message to get nonce
        const siweMessage = new SiweMessage(message);

        // Validate and consume nonce
        if (!nonceStore.validateAndConsume(siweMessage.nonce)) {
            return res.status(401).json({ error: 'Invalid or expired nonce' });
        }

        // Get expected domain from request
        const expectedDomain = getExpectedDomain(req);

        // Verify wallet signature with dynamic domain
        const isValidSignature = await verifyWalletSignature(walletAddress, signature, message, expectedDomain);
        if (!isValidSignature) {
            return res.status(401).json({ error: 'Invalid wallet signature' });
        }

        // Find user by wallet address
        const user = db.prepare(`SELECT id, role, auth_type, creator_type 
                                FROM users WHERE wallet_address = ?`).get(walletAddress) as any;

        if (!user) return res.status(401).json({ error: 'Wallet not registered' });

        const token = signJwt({ sub: user.id, role: user.role ?? 'USER' });
        const refreshToken = createRefreshToken(user.id);

        res.json({
            token,
            refreshToken: refreshToken.token,
            refreshExpiresAt: refreshToken.expiresAt,
            user: {
                id: user.id,
                authType: user.auth_type,
                walletAddress,
                web3Verified: true,
                creatorType: user.creator_type
            }
        });
    } catch (error) {
        console.error('Wallet login error:', error);
        res.status(500).json({ error: 'Wallet login failed' });
    }
});


// CONNECT WALLET TO EXISTING ACCOUNT
authRouter.post('/connect-wallet', authGuard(), async (req, res) => {
    try {
        const parsed = connectWalletSchema.safeParse(req.body);
        if (!parsed.success) return res.status(400).json(parsed.error.flatten());

        const { walletAddress, signature, message, chainId } = parsed.data;
        const userId = (req as any).user.sub;

        // Parse SIWE message to get nonce
        const siweMessage = new SiweMessage(message);

        // Validate and consume nonce
        if (!nonceStore.validateAndConsume(siweMessage.nonce)) {
            return res.status(401).json({ error: 'Invalid or expired nonce' });
        }

        // Get expected domain from request
        const expectedDomain = getExpectedDomain(req);

        // Verify wallet signature with dynamic domain
        const isValidSignature = await verifyWalletSignature(walletAddress, signature, message, expectedDomain);
        if (!isValidSignature) {
            return res.status(401).json({ error: 'Invalid wallet signature' });
        }

        // Check if wallet is already connected to another user
        const existingConnection = db.prepare('SELECT user_id FROM wallet_connections WHERE wallet_address = ?')
            .get(walletAddress) as any;

        if (existingConnection && existingConnection.user_id !== userId) {
            return res.status(409).json({ error: 'Wallet already connected to another account' });
        }

        // Connect wallet to user
        const connectionId = connectWalletToUser(userId, walletAddress, chainId);

        // Update user auth type to hybrid if they were email-only
        const user = db.prepare('SELECT auth_type FROM users WHERE id = ?').get(userId) as any;
        if (user.auth_type === 'email') {
            db.prepare('UPDATE users SET auth_type = ? WHERE id = ?').run('hybrid', userId);
        }

        res.json({
            success: true,
            connectionId,
            walletAddress,
            message: 'Wallet connected successfully'
        });
    } catch (error) {
        console.error('Connect wallet error:', error);
        res.status(500).json({ error: 'Failed to connect wallet' });
    }
});


// GENERATE NONCE FOR SIWE
authRouter.get('/siwe/nonce', (req, res) => {
    try {
        const nonce = nonceStore.generate();
        res.json({ nonce });
    } catch (error) {
        console.error('Nonce generation error:', error);
        res.status(500).json({ error: 'Failed to generate nonce' });
    }
});


// EXISTING ENDPOINTS (Enhanced)
authRouter.post('/refresh', (req, res) => {
    const parsed = refreshSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error.flatten());
    const { refreshToken: token } = parsed.data;

    // Validate refresh token
    const refreshRecord = db.prepare(`
        SELECT rt.*, u.role, u.auth_type, u.wallet_address, u.creator_type
        FROM refresh_tokens rt 
        JOIN users u ON rt.user_id = u.id 
        WHERE rt.token = ? AND rt.expires_at > datetime('now')
    `).get(token) as any;

    if (!refreshRecord) {
        return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // Revoke old token (one-time use)
    revokeRefreshToken(token);

    // Create new tokens
    const accessToken = signJwt({ sub: refreshRecord.user_id, role: refreshRecord.role });
    const newRefreshToken = createRefreshToken(refreshRecord.user_id);

    res.json({
        token: accessToken,
        refreshToken: newRefreshToken.token,
        refreshExpiresAt: newRefreshToken.expiresAt
    });
});


authRouter.post('/logout', (req, res) => {
    const parsed = z.object({ refreshToken: z.string().optional() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error.flatten());

    if (parsed.data.refreshToken) {
        revokeRefreshToken(parsed.data.refreshToken);
    }

    res.json({ ok: true });
});



authRouter.get('/me', authGuard(), (req, res) => {
    const userId = (req as any).user.sub;
    const walletInfo = getUserWalletInfo(userId);

    const user = db.prepare(`SELECT id, email, role, auth_type, creator_type, created_at, wallet_address
                            FROM users WHERE id = ?`).get(userId) as any;

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
        user: {
            ...user,
            ...walletInfo
        }
    });
});