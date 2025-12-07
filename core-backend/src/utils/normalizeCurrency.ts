export const NETWORK_ALIAS: Record<string, "base" | "optimism" | "arbitrum" | "polygon"> = {
    base: "base",
    "base-mainnet": "base",

    optimism: "optimism",
    op: "optimism",
    "optimism-mainnet": "optimism",

    arbitrum: "arbitrum",
    arb: "arbitrum",
    "arbitrum-one": "arbitrum",

    polygon: "polygon",
    matic: "polygon",
    "polygon-pos": "polygon",
    "polygon-mainnet": "polygon",
};

export function normalizeNetwork(n: string): "base" | "optimism" | "arbitrum" | "polygon" {
    const key = n?.trim().toLowerCase();
    const norm = NETWORK_ALIAS[key as keyof typeof NETWORK_ALIAS];
    if (!norm) throw new Error(`Unsupported network: ${n}`);
    return norm;
}

export function normalizeCurrency(sym: string, net: "base" | "optimism" | "arbitrum" | "polygon"): "ETH" | "USDC" | "USDT" | "MATIC" {
    const s = sym?.trim().toUpperCase();
    if (!s) throw new Error("Missing currency symbol");
    // Polygon'da native coin MATIC; ETH'ye izin verme
    if (net === "polygon" && s === "ETH") {
        throw new Error("Polygon native coin is MATIC. Use currency=MATIC on network=polygon.");
    }
    // Desteklenen set
    const allowed = net === "polygon" ? ["MATIC", "USDC", "USDT"] : ["ETH", "USDC", "USDT"];
    if (!allowed.includes(s)) {
        throw new Error(`Currency ${s} not supported on ${net}. Allowed: ${allowed.join(", ")}`);
    }
    return s as any;
}
