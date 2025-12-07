export type NetworkKey = "base" | "optimism" | "arbitrum" | "polygon";
export type CurrencyKey = "ETH" | "USDC" | "USDT" | "MATIC";

export type ServiceType =
    | "Sponsorship"
    | "Advertising"
    | "Affiliate Commission"
    | "Subscription"
    | "Donations & Tips"
    | "Other";

export type CreateInvoiceForm = {
    amount: string;            // on-chain amount (string)
    currency: CurrencyKey;     // "ETH"|"USDC"|"USDT"|"MATIC"
    network: NetworkKey;       // "base"|"optimism"|"arbitrum"|"polygon"
    description: string;
    serviceType: ServiceType | "";
    dueDate: string;           // yyyy-mm-dd (opsiyonel), boş ise backend’e ISO+30 gün gönderiyoruz
    useV2: boolean;            // sabit: true
};
