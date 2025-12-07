/**
 * Mapping between frontend currency/network combinations and Request Network V2 currency symbols
 */

// Direct mapping to full Request Network currency IDs
export const CURRENCY_ID_MAPPING: Record<string, Record<string, string>> = {
    // === Mainnets ===
    base: {
        ETH: 'ETH-base-base',
        USDC: 'USDC-base',
        USDT: 'USDT-base',
    },
    optimism: {
        // native ETH bazı listelerde çift slug ile görünebilir
        ETH: 'ETH-optimism-optimism',
        USDC: 'USDCn-optimism',
        USDT: 'USDT-optimism',
    },
    arbitrum: {
        // Request tarafında zincir slug'ı "arbitrum-one"
        ETH: 'AETH-arbitrum-one',
        USDC: 'USDC-arbitrum-one',
        USDT: 'USDT-arbitrum-one',
    },
    polygon: {
        // Polygon'un slug'ı "matic" — key'i polygon bıraktım, ID'lerde matic kullandım
        MATIC: 'MATIC-matic',
        USDC: 'USDCn-matic',
        USDT: 'USDT-matic',
    },
};

// export const CURRENCY_MAPPING: Record<string, Record<string, string>> = {
//     // Sepolia Testnet
//     sepolia: {
//         ETH: 'ETH-sepolia',      // Maps to ETH-sepolia-sepolia in Request Network
//         USDC: 'fUSDC',           // Maps to fUSDC-sepolia in Request Network
//         USDT: 'fUSDT',           // Maps to fUSDT-sepolia in Request Network
//         FAU: 'FAU'               // Maps to FAU-sepolia in Request Network
//     },

//     // Base Sepolia (if supported)
//     'base-sepolia': {
//         ETH: 'ETH-sepolia-base',         // Fallback to base
//         USDC: 'USDC'             // Fallback to base
//     },

//     // Polygon Amoy (check if supported)
//     'polygon-amoy': {
//         MATIC: 'MATIC',          // May need to check actual Request Network support
//         USDC: 'USDC',
//         USDT: 'USDT'
//     }
// };

/**
 * Get the Request Network currency symbol for our frontend currency/network combination
 */
// export function getRequestNetworkCurrencySymbol(currency: string, network: string): string {
//     const networkMapping = CURRENCY_MAPPING[network];
//     if (!networkMapping) {
//         throw new Error(`Network ${network} not supported by Request Network V2`);
//     }

//     const mappedCurrency = networkMapping[currency];
//     if (!mappedCurrency) {
//         throw new Error(`Currency ${currency} not supported on network ${network} by Request Network V2`);
//     }

//     return mappedCurrency;
// }

/**
 * Get the full Request Network currency ID directly (bypasses API call)
 */
export function getRequestNetworkCurrencyId(currency: string, network: string): string {
    const networkMapping = CURRENCY_ID_MAPPING[network];
    if (!networkMapping) {
        throw new Error(`Network ${network} not supported by Request Network V2`);
    }
    const currencyId = networkMapping[currency];
    if (!currencyId) {
        throw new Error(`Currency ${currency} not supported on network ${network} by Request Network V2`);
    }
    return currencyId;
}


// export function convertByCurrency(amount: any, paymentCurrencyId: string) {
//     if (amount === null || amount === undefined) throw new Error("amount is required");

//     const isETH = /^ETH($|-)/i.test(paymentCurrencyId);
//     const isStable = /(USDC|USDT|DAI)/i.test(paymentCurrencyId);

//     if (isStable) return amount;

//     if (!isETH) return amount; // yalnızca ETH’e özel çarpan

//     // ETH ise 4500 ile çarp
//     if (typeof amount === "bigint") return amount * 4500n;

//     const n = Number(amount);
//     if (Number.isNaN(n)) throw new Error("amount must be number-like");
//     return n * 4500;
// }



