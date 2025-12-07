/**
 * Multi-currency and Multi-network Configuration
 * Based on Request Network supported chains and currencies
 */

export interface CurrencyConfig {
    symbol: string;
    name: string;
    decimals: number;
    contractAddress?: string; // For ERC20 tokens
    native: boolean;
    displayFormat: string;
}

export interface NetworkConfig {
    chainId: number;
    name: string;
    displayName: string;
    rpcUrl: string;
    explorerUrl: string;
    testnet: boolean;
    currencies: string[]; // Supported currency symbols
}

// Supported Currencies
export const SUPPORTED_CURRENCIES: Record<string, CurrencyConfig> = {
    ETH: {
        symbol: 'ETH',
        name: 'Ethereum',
        decimals: 18,
        native: true,
        displayFormat: '0.0000'
    },
    USDC: {
        symbol: 'USDC',
        name: 'USD Coin',
        decimals: 6,
        contractAddress: '0xA0b86a33E6417c4d2AE4AE6B59cfD3A25b0e8Cb4', // Sepolia USDC
        native: false,
        displayFormat: '0.00'
    },
    USDT: {
        symbol: 'USDT',
        name: 'Tether USD',
        decimals: 6,
        contractAddress: '0x7c8dCA39bfB0CffF3F16EA0bD1b65AE6A8D7A3', // Sepolia USDT (example)
        native: false,
        displayFormat: '0.00'
    },
    MATIC: {
        symbol: 'MATIC',
        name: 'Polygon',
        decimals: 18,
        contractAddress: undefined, // Native token
        native: true,
        displayFormat: '0.0000'
    }
};

// Supported Networks
export const SUPPORTED_NETWORKS: Record<string, NetworkConfig> = {
    sepolia: {
        chainId: 11155111,
        name: 'sepolia',
        displayName: 'Ethereum Sepolia',
        rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
        explorerUrl: 'https://sepolia.etherscan.io',
        testnet: true,
        currencies: ['ETH', 'USDC', 'USDT']
    },
    'base-sepolia': {
        chainId: 84532,
        name: 'base-sepolia',
        displayName: 'Base Sepolia',
        rpcUrl: 'https://sepolia.base.org',
        explorerUrl: 'https://sepolia-explorer.base.org',
        testnet: true,
        currencies: ['ETH', 'USDC']
    },
    'polygon-amoy': {
        chainId: 80002,
        name: 'polygon-amoy',
        displayName: 'Polygon Amoy',
        rpcUrl: 'https://rpc-amoy.polygon.technology',
        explorerUrl: 'https://amoy.polygonscan.com',
        testnet: true,
        currencies: ['MATIC', 'USDC', 'USDT'] // Note: MATIC is native for Polygon
    }
};

// Helper Functions
export function getCurrencyConfig(symbol: string): CurrencyConfig | null {
    return SUPPORTED_CURRENCIES[symbol] || null;
}

export function getNetworkConfig(networkName: string): NetworkConfig | null {
    return SUPPORTED_NETWORKS[networkName] || null;
}

export function formatCurrencyAmount(amount: string, currency: string): string {
    const config = getCurrencyConfig(currency);
    if (!config) return amount;

    const numAmount = parseFloat(amount);
    return numAmount.toFixed(config.decimals === 18 ? 4 : 2);
}

export function convertToSmallestUnit(amount: string, currency: string): string {
    const config = getCurrencyConfig(currency);
    if (!config) return amount;

    const numAmount = parseFloat(amount);
    const multiplier = Math.pow(10, config.decimals);
    return (numAmount * multiplier).toString();
}

export function convertFromSmallestUnit(amount: string, currency: string): string {
    const config = getCurrencyConfig(currency);
    if (!config) return amount;

    const numAmount = parseFloat(amount);
    const divisor = Math.pow(10, config.decimals);
    return (numAmount / divisor).toString();
}

export function getAvailableCurrenciesForNetwork(networkName: string): CurrencyConfig[] {
    const network = getNetworkConfig(networkName);
    if (!network) return [];

    return network.currencies
        .map(symbol => getCurrencyConfig(symbol))
        .filter(config => config !== null) as CurrencyConfig[];
}

// Default configurations
export const DEFAULT_CURRENCY = 'ETH';
export const DEFAULT_NETWORK = 'sepolia';

// Request Network specific configurations
export const REQUEST_NETWORK_CONFIG = {
    apiUrl: 'https://gnosis.gateway.request.network/',
    supportedNetworks: Object.keys(SUPPORTED_NETWORKS),
    supportedCurrencies: Object.keys(SUPPORTED_CURRENCIES)
}; 