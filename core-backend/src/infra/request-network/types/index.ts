export interface CreateRequestV2RestInput {
    payee: string; // cüzdan adresi
    amount: string | number; // insan okunur, 10.5 gibi
    invoiceCurrencyId: string; // ör: "USD"
    paymentCurrencyId: string; // ör: "USDC-mainnet" veya "ETH-sepolia"
    isCryptoToFiatAvailable?: boolean;
    recurrence?: {
        startDate: string; // ISO8601
        frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY';
        totalExecutions?: number;
    };
}


export interface CreateRequestV2RestOutput {
    requestId: string;
    paymentReference: string;
}


export interface CurrencyRecord {
    id: string; // Request currency id, ör: "USDC-mainnet"
    name: string;
    symbol: string; // ör: "USDC"
    decimals: number;
    address?: string;
    network: string; // ör: "mainnet", "sepolia", "polygon"
    type: string; // "ERC20" | "ETH" vs.
    chainId: number;
}