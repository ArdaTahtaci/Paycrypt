import { ethers } from 'ethers';
import { SiweMessage } from 'siwe';
import crypto from 'crypto';
import { db } from '../database/db';
import { cuid } from '../../utils/ids';

// Encryption key for managed wallets (in production, use proper key management)
const ENCRYPTION_KEY_RAW = process.env.WALLET_ENCRYPTION_KEY || 'dev-key-32-chars-long-please!!!';
const ENCRYPTION_KEY = crypto.createHash('sha256').update(ENCRYPTION_KEY_RAW).digest();

// Supported networks configuration
const SUPPORTED_NETWORKS = ['sepolia', 'base-sepolia'] as const;
type SupportedNetwork = typeof SUPPORTED_NETWORKS[number];

// Token configuration for each network
const NETWORK_TOKENS = {
    'sepolia': {
        'ETH': { symbol: 'ETH', decimals: 18, address: null },
        'USDC': { symbol: 'USDC', decimals: 6, address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' },
        'USDT': { symbol: 'USDT', decimals: 6, address: '0x7169D38820dfd117C3FA1f22a697dBA58d90BA06' }
    },
    'base-sepolia': {
        'ETH': { symbol: 'ETH', decimals: 18, address: null },
        'USDC': { symbol: 'USDC', decimals: 6, address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' }
    }
} as const;

// Balance DTO interface
export interface NetworkBalance {
    network: string;
    eth: string;
    usdc?: string;
    usdt?: string;
}

export interface TotalBalance {
    networks: NetworkBalance[];
    totals: {
        eth: string;
        usdc: string;
        usdt: string;
    };
}

/**
 * Create a managed wallet for non-Web3 users
 */
export function createManagedWallet(userId: string): { walletAddress: string; managedWalletId: string } {
    try {
        console.log(`Creating managed wallet for user: ${userId}`);

        // Generate new wallet
        const wallet = ethers.Wallet.createRandom();
        const walletAddress = wallet.address;
        const privateKey = wallet.privateKey;

        console.log(`Generated wallet address: ${walletAddress}`);

        // Encrypt private key
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
        let encryptedPrivateKey = cipher.update(privateKey, 'utf8', 'hex');
        encryptedPrivateKey += cipher.final('hex');
        const encryptedData = iv.toString('hex') + ':' + encryptedPrivateKey;

        console.log(`Encrypted private key successfully`);

        // Store in database
        const managedWalletId = cuid();
        console.log(`Inserting managed wallet with ID: ${managedWalletId}`);

        db.prepare(`INSERT INTO managed_wallets (id, user_id, wallet_address, private_key_encrypted) 
                    VALUES (?, ?, ?, ?)`)
            .run(managedWalletId, userId, walletAddress, encryptedData);

        console.log(`✓ Created managed wallet for user ${userId}: ${walletAddress}`);

        return { walletAddress, managedWalletId };
    } catch (error) {
        console.error('Error creating managed wallet:', error);
        throw error;
    }
}

/**
 * Get decrypted wallet for managed wallet operations
 */
export function getManagedWallet(managedWalletId: string): ethers.Wallet | null {
    const walletRecord = db.prepare('SELECT * FROM managed_wallets WHERE id = ?')
        .get(managedWalletId) as any;

    if (!walletRecord) return null;

    try {
        // Decrypt private key
        const encryptedData = walletRecord.private_key_encrypted;
        const [ivHex, encryptedHex] = encryptedData.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
        let decryptedPrivateKey = decipher.update(encryptedHex, 'hex', 'utf8');
        decryptedPrivateKey += decipher.final('utf8');

        console.log("##############################")
        console.log(decryptedPrivateKey)

        return new ethers.Wallet(decryptedPrivateKey);
    } catch (error) {
        console.error('Failed to decrypt managed wallet:', error);
        return null;
    }
}

/**
 * Verify Web3 wallet signature for authentication
 * Uses dynamic domain from request headers or environment variable
 */
export async function verifyWalletSignature(
    walletAddress: string,
    signature: string,
    message: string,
    expectedDomain?: string | null
): Promise<boolean> {
    try {
        // Ensure both addresses are properly checksummed for comparison
        const checksummedWalletAddress = ethers.utils.getAddress(walletAddress);

        // Parse SIWE message
        const siweMessage = new SiweMessage(message);

        // If expectedDomain is null (development mode), use the domain from the message
        // If expectedDomain is provided (production mode), use it for strict validation
        const domainToVerify = expectedDomain || siweMessage.domain;

        // Verify the signature
        const result = await siweMessage.verify({
            signature,
            domain: domainToVerify,
            nonce: siweMessage.nonce,
        });

        // Compare checksummed addresses
        const checksummedMessageAddress = ethers.utils.getAddress(siweMessage.address);
        return result.success && checksummedMessageAddress === checksummedWalletAddress;
    } catch (error) {
        console.error('Signature verification failed:', error);
        return false;
    }
}

/**
 * Helper function to get expected domain from request or environment
 * In development (no PUBLIC_APP_URL), returns null to skip domain validation
 * In production, returns the configured PUBLIC_APP_URL domain
 */
export function getExpectedDomain(req?: any): string | null {
    // In production, use PUBLIC_APP_URL for strict domain validation
    if (process.env.PUBLIC_APP_URL) {
        try {
            return new URL(process.env.PUBLIC_APP_URL).host;
        } catch (error) {
            console.error('Invalid PUBLIC_APP_URL:', error);
        }
    }

    // In development (no PUBLIC_APP_URL), return null to accept the domain from the message
    // This allows frontend (localhost:5173) and backend (localhost:3000) to work together
    return null;
}

/**
 * Connect wallet to existing user account
 */
export function connectWalletToUser(
    userId: string,
    walletAddress: string,
    chainId: number = 1
): string {
    const connectionId = cuid();

    // Check if this is the user's first wallet connection
    const existingConnections = db.prepare('SELECT COUNT(*) as count FROM wallet_connections WHERE user_id = ?')
        .get(userId) as { count: number };

    const isPrimary = existingConnections.count === 0;

    db.prepare(`INSERT INTO wallet_connections (id, user_id, wallet_address, chain_id, is_primary) 
                VALUES (?, ?, ?, ?, ?)`)
        .run(connectionId, userId, walletAddress, chainId, isPrimary ? 1 : 0);

    // Update user record with primary wallet address
    if (isPrimary) {
        db.prepare('UPDATE users SET wallet_address = ?, web3_verified = 1 WHERE id = ?')
            .run(walletAddress, userId);
    }

    console.log(`✓ Connected wallet ${walletAddress} to user ${userId}`);

    return connectionId;
}

/**
 * Get user's wallet information
 */
export function getUserWalletInfo(userId: string) {
    const user = db.prepare('SELECT wallet_address, managed_wallet_id, auth_type, web3_verified FROM users WHERE id = ?')
        .get(userId) as any;

    if (!user) return null;

    const walletConnections = db.prepare('SELECT * FROM wallet_connections WHERE user_id = ? ORDER BY is_primary DESC, connected_at DESC')
        .all(userId);

    const managedWallet = user.managed_wallet_id
        ? db.prepare('SELECT wallet_address FROM managed_wallets WHERE id = ?').get(user.managed_wallet_id) as any
        : null;

    return {
        authType: user.auth_type,
        web3Verified: user.web3_verified === 1,
        primaryWallet: user.wallet_address,
        managedWallet: managedWallet?.wallet_address || null,
        connectedWallets: walletConnections,
    };
}

/**
 * Get wallet balance for a specific address and network
 */
export async function getWalletBalance(walletAddress: string, network: string): Promise<{
    eth: string;
    usdc?: string;
    usdt?: string;
}> {
    try {
        // Configure provider based on network
        const rpcUrl = getRpcUrl(network);
        const provider = new ethers.providers.JsonRpcProvider(rpcUrl);

        // Get ETH balance
        const ethBalance = await provider.getBalance(walletAddress);
        const ethBalanceFormatted = ethers.utils.formatEther(ethBalance);

        const result: any = {
            eth: ethBalanceFormatted
        };

        // Get ERC20 token balances based on network configuration
        const networkTokens = NETWORK_TOKENS[network as SupportedNetwork];
        if (networkTokens) {
            for (const [tokenType, tokenConfig] of Object.entries(networkTokens)) {
                if (tokenType !== 'ETH' && tokenConfig.address) {
                    try {
                        const tokenBalance = await getERC20Balance(provider, walletAddress, tokenConfig.address, tokenConfig.decimals);
                        result[tokenType.toLowerCase()] = tokenBalance;
                    } catch (error) {
                        console.log(`Failed to fetch ${tokenType} balance on ${network}:`, error);
                        result[tokenType.toLowerCase()] = '0';
                    }
                }
            }
        }


        return result;
    } catch (error) {
        console.error('Failed to get wallet balance:', error);
        throw error;
    }
}

/**
 * Get multi-network wallet balance for all supported networks
 */
export async function getMultiNetworkBalance(walletAddress: string): Promise<TotalBalance> {
    const networkBalances: NetworkBalance[] = [];
    let totalEth = ethers.BigNumber.from(0);
    let totalUsdc = ethers.BigNumber.from(0);
    let totalUsdt = ethers.BigNumber.from(0);

    // Fetch balances for all supported networks
    for (const network of SUPPORTED_NETWORKS) {
        try {
            const balance = await getWalletBalance(walletAddress, network);
            networkBalances.push({
                network,
                eth: balance.eth,
                usdc: balance.usdc,
                usdt: balance.usdt
            });

            // Add to totals
            totalEth = totalEth.add(ethers.utils.parseEther(balance.eth));
            if (balance.usdc) {
                totalUsdc = totalUsdc.add(ethers.utils.parseUnits(balance.usdc, 6));
            }
            if (balance.usdt) {
                totalUsdt = totalUsdt.add(ethers.utils.parseUnits(balance.usdt, 6));
            }
        } catch (error) {
            console.error(`Failed to get balance for ${network}:`, error);
            // Add zero balance for failed network
            networkBalances.push({
                network,
                eth: '0',
                usdc: '0',
                usdt: '0'
            });
        }
    }

    return {
        networks: networkBalances,
        totals: {
            eth: ethers.utils.formatEther(totalEth),
            usdc: ethers.utils.formatUnits(totalUsdc, 6),
            usdt: ethers.utils.formatUnits(totalUsdt, 6)
        }
    };
}

/**
 * Get ERC20 token balance
 */
async function getERC20Balance(provider: ethers.providers.Provider, walletAddress: string, tokenAddress: string, decimals: number): Promise<string> {
    const tokenContract = new ethers.Contract(
        tokenAddress,
        ['function balanceOf(address owner) view returns (uint256)'],
        provider
    );

    const balance = await tokenContract.balanceOf(walletAddress);
    return ethers.utils.formatUnits(balance, decimals);
}

/**
 * Send tokens from managed wallet
 */
export async function sendTokensFromManagedWallet(
    managedWalletId: string,
    toAddress: string,
    amount: string,
    tokenType: 'ETH' | 'USDC' | 'USDT' = 'ETH',
    network: string
): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
        const wallet = getManagedWallet(managedWalletId);
        if (!wallet) {
            return { success: false, error: 'Managed wallet not found' };
        }

        const rpcUrl = getRpcUrl(network);
        const provider = new ethers.providers.JsonRpcProvider(rpcUrl);
        const connectedWallet = wallet.connect(provider);

        let tx;

        if (tokenType === 'ETH') {
            // Send ETH
            const amountWei = ethers.utils.parseEther(amount);
            tx = await connectedWallet.sendTransaction({
                to: toAddress,
                value: amountWei,
                gasLimit: 21000
            });
        } else {
            // Send ERC20 token
            const tokenAddress = getTokenAddress(tokenType, network);
            if (!tokenAddress) {
                return { success: false, error: 'Token not supported on this network' };
            }

            const tokenContract = new ethers.Contract(
                tokenAddress,
                ['function transfer(address to, uint256 amount) external returns (bool)'],
                connectedWallet
            );

            const decimals = tokenType === 'USDC' || tokenType === 'USDT' ? 6 : 18;
            const amountUnits = ethers.utils.parseUnits(amount, decimals);

            tx = await tokenContract.transfer(toAddress, amountUnits);
        }

        // Wait for transaction confirmation
        const receipt = await tx.wait();

        if (receipt.status === 1) {
            return { success: true, txHash: tx.hash };
        } else {
            return { success: false, error: 'Transaction failed' };
        }

    } catch (error: any) {
        console.error('Failed to send tokens:', error);
        return { success: false, error: error.message || 'Transaction failed' };
    }
}

/**
 * Get RPC URL for network
 */
function getRpcUrl(network: string): string {

    const rpcUrls = {
        'sepolia': process.env.SEPOLIA_RPC_ENDPOINT,
        'base': process.env.BASE_SEPOLIA_RPC_ENDPOINT,
        'polygon-amoy': 'https://rpc-amoy.polygon.technology'
    } as const;

    return (rpcUrls as Record<string, string>)[network] ?? rpcUrls['base'];
}

function getTokenAddress(tokenType: string, network: string): string | null {
    const addresses = {
        'sepolia': {
            'USDC': '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
            'USDT': '0x7169D38820dfd117C3FA1f22a697dBA58d90BA06'
        },
        'base-sepolia': {
            'USDC': '0x036CbD53842c5426634e7929541eC2318f3dCF7e'
        },
        'polygon-amoy': {
            'USDC': '0x41e94eb019c0762f9bfcf9fb1e58725bfb0e7582',
            'USDT': '0xc2132d05d31c914a87c6611c10748aeb04b58e8f'
        }
    } as const;

    const netMap = (addresses as Record<string, Record<string, string>>)[network];
    return netMap ? (netMap[tokenType] ?? null) : null;
}

