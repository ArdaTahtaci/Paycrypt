import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authGuard } from '../../auth/services/jwt';
import { getUserWalletInfo, getWalletBalance, getMultiNetworkBalance, sendTokensFromManagedWallet } from '../../../infra/blockchain/wallet';
import { db } from '../../../infra/database/db';

export const walletRouter = Router();

// Schema for send tokens request
const sendTokensSchema = z.object({
    toAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
    amount: z.string().min(1, 'Amount is required'),
    tokenType: z.enum(['ETH', 'USDC', 'USDT']).default('ETH'),
    network: z.string().default('sepolia')
});

// GET /wallet/info - Get user's wallet information
walletRouter.get('/info', authGuard('USER'), async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.sub;
        const walletInfo = getUserWalletInfo(userId);

        if (!walletInfo) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            success: true,
            walletInfo
        });
    } catch (error) {
        console.error('Failed to get wallet info:', error);
        res.status(500).json({ error: 'Failed to get wallet information' });
    }
});

// GET /wallet/balance/:address - Get wallet balance for specific network
walletRouter.get('/balance/:address', authGuard('USER'), async (req: Request, res: Response) => {
    try {
        const { address } = req.params;
        const { network = 'sepolia' } = req.query;

        if (!address || !address.match(/^0x[a-fA-F0-9]{40}$/)) {
            return res.status(400).json({ error: 'Invalid wallet address' });
        }
        console.log(address)

        const balance = await getWalletBalance(address, network as string);
        console.log(balance)
        res.json({
            success: true,
            balance,
            network
        });
    } catch (error) {
        console.error('Failed to get wallet balance:', error);
        res.status(500).json({ error: 'Failed to get wallet balance' });
    }
});

// GET /wallet/balance-multi/:address - Get multi-network wallet balance
walletRouter.get('/balance-multi/:address', authGuard('USER'), async (req: Request, res: Response) => {
    try {
        const { address } = req.params;

        if (!address || !address.match(/^0x[a-fA-F0-9]{40}$/)) {
            return res.status(400).json({ error: 'Invalid wallet address' });
        }
        console.log(`Getting multi-network balance for: ${address}`);

        const multiBalance = await getMultiNetworkBalance(address);
        console.log(multiBalance);
        res.json({
            success: true,
            balance: multiBalance
        });
    } catch (error) {
        console.error('Failed to get multi-network wallet balance:', error);
        res.status(500).json({ error: 'Failed to get multi-network wallet balance' });
    }
});

// POST /wallet/send - Send tokens from managed wallet
walletRouter.post('/send', authGuard('USER'), async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.sub;
        const body = sendTokensSchema.parse(req.body);

        // Get user's managed wallet
        const user = getUserWalletInfo(userId);
        if (!user || !user.managedWallet) {
            return res.status(400).json({ error: 'No managed wallet found for this user' });
        }

        // Get managed wallet ID from database
        const managedWalletRecord = db.prepare('SELECT id FROM managed_wallets WHERE user_id = ?')
            .get(userId) as any;

        if (!managedWalletRecord) {
            return res.status(400).json({ error: 'Managed wallet not found' });
        }

        const result = await sendTokensFromManagedWallet(
            managedWalletRecord.id,
            body.toAddress,
            body.amount,
            body.tokenType,
            body.network
        );

        if (result.success) {
            res.json({
                success: true,
                txHash: result.txHash,
                message: 'Transaction sent successfully'
            });
        } else {
            res.status(400).json({
                success: false,
                error: result.error
            });
        }
    } catch (error) {
        console.error('Failed to send tokens:', error);
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Invalid request data', details: error.errors });
        }
        res.status(500).json({ error: 'Failed to send tokens' });
    }
});

// GET /wallet/faucet-address - Get faucet address for testing
walletRouter.get('/faucet-address', authGuard('USER'), async (req: Request, res: Response) => {
    // This is a test endpoint to get the faucet address for testing
    // In production, this should be removed or secured
    res.json({
        success: true,
        faucetAddress: '0x3C1374932FD306422831a6B4Ab11D3BaFcF48c8C', // Test faucet address
        message: 'Use this address to send test tokens back to faucet'
    });
});
