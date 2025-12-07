export type InvoiceStatus = "created" | "pending" | "paid" | "overpaid";

export interface InvoiceListItem {
    id: string;
    number: string;
    created_at: string;
    updated_at?: string;
    due_date?: string | null;

    // stored at creation
    amount: string | number;
    currency_symbol: "ETH" | "USDC" | "USDT" | "MATIC";
    network: "base" | "optimism" | "arbitrum" | "polygon";

    // request/payment state
    request_id?: string;
    request_status: InvoiceStatus;
    payment_reference?: string;

    // optional on-chain settlement fields
    paid_at?: string;
    paid_amount?: string | number;   // smallest units
    currency_decimals?: number;      // e.g., 18 or 6
    payment_tx_hash?: string;
    payment_address?: string;

    // convenience
    paymentLink?: string;

    service_type?: string; // backend snake_case
    serviceType?: string;
}
