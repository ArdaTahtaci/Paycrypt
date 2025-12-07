export function getProviderName(): string | undefined {
    const eth: any = (globalThis as any).ethereum;
    if (!eth) return undefined;
    const providers: any[] = eth.providers?.length ? eth.providers : [eth];

    const name = (p: any) => {
        if (p.isMetaMask) return "MetaMask";
        if (p.isRabby) return "Rabby";
        if (p.isBraveWallet) return "Brave Wallet";
        if (p.isCoinbaseWallet) return "Coinbase Wallet";
        if (p.isOkxWallet) return "OKX Wallet";
        if (p.isZerion) return "Zerion";
        if (p.isPhantom) return "Phantom (EVM)";
        return undefined;
    };

    for (const p of providers) {
        const n = name(p);
        if (n) return n;
    }
    return "Injected";
}
