export type PayStatus = "created" | "pending" | "paid" | "expired" | "canceled";

export type PaymentParams = {
    requestId: string;
    invoiceNumber?: string;
    payee?: string;
    description?: string;
    amount: string | number;
    currency: "ETH" | "USDC" | "USDT" | "MATIC";
    decimals?: number;
    network?: "base" | "optimism" | "arbitrum" | "polygon";
    chainId?: number;
    price_lock_expiry?: string;
    status?: PayStatus;
    dueDate?: string;
    fiat?: {
        price_source?: string;
        locked_exchange_rate?: number | string; // USD / token
    };
};

export type PaymentInstructions = {
    // Request V2 instructions: array of raw txs to send (to/data/value)
    transactions: Array<{
        to: `0x${string}`;
        data?: `0x${string}`;
        value?: string | { hex?: string } | number;
    }>;
};
