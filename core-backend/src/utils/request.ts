import axios from 'axios';
import { CurrencyRecord } from '../infra/request-network/types';

const BASE_URL = process.env.REQUEST_API_BASE_URL ?? 'https://api.request.network';
const API_KEY = "rn_273gpqxlomuoruu7byrmpydkimnfbrpd";

export function requireEnv(name: string, value: string | undefined): asserts value is string {
    if (!value) throw new Error(`Missing env: ${name}`);
}


/**
* Ağ + sembolden currency id çözümleyici (ör: symbol=USDC, network=polygon → id="USDC-polygon").
* Not: Id formatını hard-code etmeyin; V2 endpointinden doğruluyoruz.
*/
export async function resolveCurrencyId(symbol: string, network: string): Promise<string> {
    requireEnv('REQUEST_API_KEY', API_KEY);
    const url = `${BASE_URL}/v2/currencies`;
    const res = await axios.get<CurrencyRecord[]>(url, {
        headers: { 'x-api-key': API_KEY },
        params: { symbol, network, firstOnly: 'true' },
        timeout: 15_000,
    });
    const rec = res.data?.[0];
    if (!rec) throw new Error(`Unsupported currency on network: ${symbol}-${network}`);
    return rec.id; // ör: "USDC-mainnet"
}