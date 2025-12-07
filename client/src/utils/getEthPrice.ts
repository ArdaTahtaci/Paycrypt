// etherscan tabanlı fiyat çekme
export async function getEthPrice(): Promise<number> {
    const apiKey = import.meta.env.ETHRESCAN_API_KEY as string | undefined;
    if (!apiKey) throw new Error("Missing import.meta.env.ETHRESCAN_API_KEY");

    const url = new URL("https://api.etherscan.io/api");
    url.searchParams.set("module", "stats");
    url.searchParams.set("action", "ethprice");
    url.searchParams.set("apikey", apiKey);

    const res = await fetch(url.toString(), {
        headers: { accept: "application/json" },
    });

    if (!res.ok) {
        let body: unknown = {};
        try { body = await res.json(); } catch { /* ignore */ }
        throw new Error(`HTTP ${res.status}: ${res.statusText} ${JSON.stringify(body)}`);
    }

    type EtherscanPrice = {
        status: "1" | "0";
        message: string;
        result:
        | { ethusd?: string; ethusd_timestamp?: string; ethbtc?: string; ethbtc_timestamp?: string }
        | string; // bazı hatalarda result string gelebilir
    };

    const data = (await res.json()) as EtherscanPrice;

    if (data.status !== "1" || typeof data.result !== "object" || data.result === null) {
        throw new Error(`Etherscan error: ${data.message ?? "unknown"} (${JSON.stringify(data.result)})`);
    }

    const ethUsdStr = (data.result as { ethusd?: string }).ethusd;
    const ethUsd = ethUsdStr ? Number(ethUsdStr) : NaN;

    if (!Number.isFinite(ethUsd)) {
        throw new Error("ETH/USD price not available from Etherscan");
    }
    return ethUsd;
}

type ConvertOpts = {
    ethUsd?: number;          // canlı fiyatı dışarıdan ver (önbellekten vs.)
    fallbackEthUsd?: number;  // canlı fiyat yoksa kullanılacak sabit
};

/**
 * Senkron kullanım (UI’de mevcut kullanım için).
 * Stable’larda aynen döner, ETH ise USD’ye çevirir (varsayılan fallback 4500).
 */
export function convertByCurrency(
    amount: number | string,
    paymentCurrencyIdOrSymbol: string,
    opts: ConvertOpts = {}
): number {
    if (amount === null || amount === undefined) {
        throw new Error("amount is required");
    }

    const n = typeof amount === "number" ? amount : Number(amount);
    if (!Number.isFinite(n)) throw new Error("amount must be number-like");

    const isETH = /^ETH($|-)/i.test(paymentCurrencyIdOrSymbol);
    const isStable = /(USDC|USDT|DAI)/i.test(paymentCurrencyIdOrSymbol);

    if (isStable) return n;
    if (!isETH) return n;

    const usd = opts.ethUsd ?? opts.fallbackEthUsd ?? 4500;
    return n * usd;
}

/**
 * İstersen canlı kurla asenkron hesaplama.
 */
export async function convertByCurrencyAsync(
    amount: number | string,
    paymentCurrencyIdOrSymbol: string,
    fallbackEthUsd = 4500
): Promise<number> {
    const ethUsd = await getEthPrice().catch(() => fallbackEthUsd);
    return convertByCurrency(amount, paymentCurrencyIdOrSymbol, {
        ethUsd,
        fallbackEthUsd,
    });
}
