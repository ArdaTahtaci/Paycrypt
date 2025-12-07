// src/pages/Wallet.tsx
import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

type ConnectedWallet = {
    id: string | number;
    wallet_address: string;
    chain_id?: number | string;
    is_primary?: boolean;
};

type WalletInfo = {
    authType?: string;
    web3Verified?: boolean;
    primaryWallet?: string | null;
    managedWallet?: string | null;
    connectedWallets?: ConnectedWallet[];
};

type SingleBalance = {
    eth?: string | number;
    usdc?: string | number;
    usdt?: string | number;
};

type MultiBalance = {
    totals: {
        eth?: string | number;
        usdc?: string | number;
        usdt?: string | number;
    };
    // (opsiyonel: ağ bazlı detay varsa backend ekleyebilir)
};

type SendForm = {
    toAddress: string;
    amount: string;     // backend'in beklediği formatı bozmayalım
    tokenType: "ETH" | "USDC" | "USDT";
    network: string;    // "sepolia" | "base" | "polygon-amoy" ... (serbest bırakıyoruz)
};

export default function Wallet() {

    const [walletInfo, setWalletInfo] = useState<WalletInfo | null>(null);
    const [balance, setBalance] = useState<SingleBalance | null>(null);
    const [multiBalance, setMultiBalance] = useState<MultiBalance | null>(null);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [faucetAddress, setFaucetAddress] = useState("");

    const [sendForm, setSendForm] = useState<SendForm>({
        toAddress: "",
        amount: "",
        tokenType: "ETH",
        network: "base",
    });

    useEffect(() => {
        fetchWalletInfo();
        fetchFaucetAddress();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function fetchWalletInfo() {
        try {
            setLoading(true);
            const { data } = await axios.get<{ walletInfo: WalletInfo }>(`${API_BASE}/wallet/info`);
            setWalletInfo(data.walletInfo);

            if (data.walletInfo?.managedWallet) {
                // Basit mod: tek ağ. Mantıklı bir varsayılan seç (örn. base).
                await fetchBalance(data.walletInfo.managedWallet, "base");
            } else if (data.walletInfo?.primaryWallet) {
                // Web3 native: çoklu ağ toplam
                await fetchMultiBalance(data.walletInfo.primaryWallet);
            }

        } catch (err) {
            console.error("Failed to fetch wallet info:", err);
            toast.error("Failed to load wallet information");
        } finally {
            setLoading(false);
        }
    }

    async function fetchBalance(address: string, network: string) {
        try {
            const { data } = await axios.get<{ balance: SingleBalance }>(
                `${API_BASE}/wallet/balance/${address}?network=${encodeURIComponent(network)}`
            );
            setBalance(data.balance);
        } catch (err) {
            console.error("Failed to fetch balance:", err);
            toast.error("Failed to load wallet balance");
        }
    }

    async function fetchMultiBalance(address: string) {
        try {
            const { data } = await axios.get<{ balance: MultiBalance }>(
                `${API_BASE}/wallet/balance-multi/${address}`
            );
            setMultiBalance(data.balance);
        } catch (err) {
            console.error("Failed to fetch multi-network balance:", err);
            toast.error("Failed to load multi-network wallet balance");
        }
    }

    async function fetchFaucetAddress() {
        try {
            const { data } = await axios.get<{ faucetAddress: string }>(`${API_BASE}/wallet/faucet-address`);
            setFaucetAddress(data.faucetAddress || "");
        } catch (err) {
            console.error("Failed to fetch faucet address:", err);
        }
    }

    function copyToClipboard(text: string) {
        navigator.clipboard.writeText(text);
        toast.success("Address copied to clipboard!");
    }

    function formatAddress(addr?: string | null) {
        if (!addr) return "";
        return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
    }

    function formatBalance(v: unknown, decimals = 6) {
        const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : 0;
        if (!isFinite(n)) return "0";
        return n.toFixed(decimals);
    }

    async function handleSendTokens(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!sendForm.toAddress || !sendForm.amount) {
            toast.error("Please fill in all required fields");
            return;
        }
        if (!/^0x[a-fA-F0-9]{40}$/.test(sendForm.toAddress)) {
            toast.error("Invalid Ethereum address");
            return;
        }

        try {
            setSending(true);
            // Backend endpoint & body AYNI tutuldu
            const { data } = await axios.post<{ success?: boolean; txHash?: string; error?: string }>(
                `${API_BASE}/wallet/send`,
                sendForm
            );

            if (data.success) {
                toast.success(`Transaction sent! Hash: ${data.txHash}`);
                setSendForm({ toAddress: "", amount: "", tokenType: "ETH", network: "base" });

                // Gönderimden sonra bakiyeyi yenile
                if (walletInfo?.managedWallet) {
                    await fetchMultiBalance(walletInfo.managedWallet);
                } else if (walletInfo?.primaryWallet) {
                    await fetchBalance(walletInfo.primaryWallet, sendForm.network);
                }
            } else {
                toast.error(data.error || "Failed to send tokens");
            }
        } catch (err: any) {
            console.error("Failed to send tokens:", err);
            toast.error(err?.response?.data?.error || "Failed to send tokens");
        } finally {
            setSending(false);
        }
    }

    // Get the current balance data
    const currentBalance = multiBalance || balance;
    const hasBalance = currentBalance && (
        (multiBalance && (multiBalance.totals.eth || multiBalance.totals.usdc || multiBalance.totals.usdt)) ||
        (balance && (balance.eth || balance.usdc || balance.usdt))
    );

    // Calculate total portfolio value (simplified)
    const calculatePortfolioValue = () => {
        if (!currentBalance) return 0;

        const ethPrice = 2000; // Simplified - in real app, fetch from API
        const usdcPrice = 1;
        const usdtPrice = 1;

        const ethAmount = multiBalance ?
            parseFloat(String(multiBalance.totals.eth || 0)) :
            parseFloat(String(balance?.eth || 0));
        const usdcAmount = multiBalance ?
            parseFloat(String(multiBalance.totals.usdc || 0)) :
            parseFloat(String(balance?.usdc || 0));
        const usdtAmount = multiBalance ?
            parseFloat(String(multiBalance.totals.usdt || 0)) :
            parseFloat(String(balance?.usdt || 0));

        return (ethAmount * ethPrice) + (usdcAmount * usdcPrice) + (usdtAmount * usdtPrice);
    };

    if (loading) {
        return (
            <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-600 flex items-center justify-center animate-pulse">
                        <svg className="w-10 h-10 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Loading Wallet</h2>
                    <p className="text-gray-600">Connecting to your digital assets...</p>
                    <div className="mt-6 w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-400 to-purple-600 rounded-full animate-pulse"></div>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen relative overflow-hidden">
            {/* Dynamic Background - Crypto-themed */}
            <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black">
                <div className="absolute inset-0 bg-gradient-to-t from-transparent via-blue-900/10 to-transparent"></div>
                {/* Floating crypto orbs */}
                <div className="absolute top-20 left-20 w-96 h-96 rounded-full blur-3xl opacity-15 animate-pulse" style={{ backgroundColor: '#627eea' }}></div>
                <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full blur-3xl opacity-10 animate-pulse" style={{ backgroundColor: '#8247e5', animationDelay: '2s' }}></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl opacity-5" style={{ backgroundColor: '#00D4AA' }}></div>
            </div>

            {/* Header Section */}
            <div className="relative z-10 pt-8 pb-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <div className="flex items-center gap-3 mb-8 justify-center">
                            <div className="w-16 h-16 rounded-3xl flex items-center justify-center" style={{ backgroundColor: 'rgba(98, 126, 234, 0.15)', border: '2px solid rgba(98, 126, 234, 0.3)' }}>
                                <svg className="w-8 h-8" style={{ color: '#627eea' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                        </div>
                        <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white mb-8 tracking-tight">
                            Your Digital
                            <br />
                            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-green-400 bg-clip-text text-transparent">
                                Wallet
                            </span>
                        </h1>
                        <p className="text-xl text-gray-200 max-w-3xl mx-auto leading-relaxed mb-8">
                            Manage your crypto assets, send tokens across networks, and track your portfolio with confidence.
                        </p>

                        {/* Portfolio Value Display */}
                        {hasBalance && (
                            <div className="inline-flex items-center gap-4 px-6 py-3 rounded-full bg-white/10 border border-white/20 backdrop-blur-md">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-400 to-blue-400 flex items-center justify-center">
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="text-sm text-gray-300">Portfolio Value</div>
                                    <div className="text-lg font-bold text-white">${calculatePortfolioValue().toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                </div>
                            </div>
                        )}

                        {/* Progress Indicator */}
                        <div className="flex items-center justify-center gap-2 mt-12">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <span className="text-sm font-medium text-gray-300">Overview</span>
                            </div>
                            <div className="w-12 h-0.5 bg-blue-500/30 mx-2"></div>
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full border-2 border-purple-500/30 flex items-center justify-center">
                                    <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                    </svg>
                                </div>
                                <span className="text-sm font-medium text-purple-400">Balances</span>
                            </div>
                            <div className="w-12 h-0.5 bg-gray-600 mx-2"></div>
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full border-2 border-gray-600 flex items-center justify-center">
                                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                    </svg>
                                </div>
                                <span className="text-sm font-medium text-gray-500">Send</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content - Vertical Flow */}
            <div className="relative z-10 pb-20">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="space-y-16">

                        {/* Section 1: Wallet Overview */}
                        <div className="relative">
                            <div className="absolute -left-8 top-0 w-1 h-full bg-gradient-to-b from-blue-500 to-transparent opacity-30"></div>
                            <div className="pl-8">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center shadow-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-white mb-1">Wallet Overview</h2>
                                        <p className="text-gray-300">Your wallet connection and security status</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-400 to-blue-400 flex items-center justify-center">
                                                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                                </svg>
                                            </div>
                                            <div className="text-sm text-gray-300">Authentication Type</div>
                                        </div>
                                        <div className="font-semibold text-white flex items-center gap-2">
                                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${walletInfo?.authType === 'wallet'
                                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                                    : 'bg-green-500/20 text-green-300 border border-green-500/30'
                                                }`}>
                                                {walletInfo?.authType === 'wallet' ? (
                                                    <>
                                                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                                        </svg>
                                                        Web3 Native
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                                                        </svg>
                                                        Email + Managed
                                                    </>
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${walletInfo?.web3Verified ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-gray-400 to-gray-600'
                                                }`}>
                                                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={walletInfo?.web3Verified ? "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" : "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"} />
                                                </svg>
                                            </div>
                                            <div className="text-sm text-gray-300">Verification Status</div>
                                        </div>
                                        <div className="font-semibold text-white">
                                            {walletInfo?.web3Verified ? (
                                                <span className="text-green-300">✓ Verified</span>
                                            ) : (
                                                <span className="text-gray-300">Pending</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Wallet Addresses */}
                                <div className="mt-8 space-y-4">
                                    {walletInfo?.primaryWallet && (
                                        <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <div className="text-sm text-gray-300 mb-1">Primary Wallet</div>
                                                    <div className="font-mono text-white text-sm">{formatAddress(walletInfo.primaryWallet)}</div>
                                                </div>
                                                <button
                                                    onClick={() => copyToClipboard(walletInfo.primaryWallet!)}
                                                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors duration-200"
                                                >
                                                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {walletInfo?.managedWallet && (
                                        <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <div className="text-sm text-gray-300 mb-1">Managed Wallet</div>
                                                    <div className="font-mono text-white text-sm">{formatAddress(walletInfo.managedWallet)}</div>
                                                </div>
                                                <button
                                                    onClick={() => copyToClipboard(walletInfo.managedWallet!)}
                                                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors duration-200"
                                                >
                                                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Section 2: Token Balances */}
                        {hasBalance && (
                            <div className="relative">
                                <div className="absolute -left-8 top-0 w-1 h-full bg-gradient-to-b from-purple-500 via-purple-500/50 to-transparent opacity-30"></div>
                                <div className="pl-8">
                                    <div className="flex items-center gap-4 mb-8">
                                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg">
                                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-bold text-white mb-1">Token Balances</h2>
                                            <p className="text-gray-300">Your crypto asset portfolio across all networks</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {/* ETH Balance */}
                                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 relative overflow-hidden">
                                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent"></div>
                                            <div className="relative">
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-400 to-blue-600 flex items-center justify-center">
                                                        <span className="text-white font-bold text-sm">Ξ</span>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-gray-300">Ethereum</div>
                                                        <div className="text-xs text-gray-400">ETH</div>
                                                    </div>
                                                </div>
                                                <div className="text-2xl font-bold text-white mb-1">
                                                    {multiBalance ? formatBalance(multiBalance.totals.eth, 6) : formatBalance(balance?.eth, 6)}
                                                </div>
                                                <div className="text-sm text-gray-300">
                                                    ≈ ${(parseFloat(multiBalance ? String(multiBalance.totals.eth || 0) : String(balance?.eth || 0)) * 2000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                        </div>

                                        {/* USDC Balance */}
                                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 relative overflow-hidden">
                                            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent"></div>
                                            <div className="relative">
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-green-400 to-green-600 flex items-center justify-center">
                                                        <span className="text-white font-bold text-xs">$C</span>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-gray-300">USD Coin</div>
                                                        <div className="text-xs text-gray-400">USDC</div>
                                                    </div>
                                                </div>
                                                <div className="text-2xl font-bold text-white mb-1">
                                                    {multiBalance ? formatBalance(multiBalance.totals.usdc, 2) : formatBalance(balance?.usdc, 2)}
                                                </div>
                                                <div className="text-sm text-gray-300">
                                                    ≈ ${(parseFloat(multiBalance ? String(multiBalance.totals.usdc || 0) : String(balance?.usdc || 0))).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                        </div>

                                        {/* USDT Balance */}
                                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 relative overflow-hidden">
                                            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-transparent"></div>
                                            <div className="relative">
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 flex items-center justify-center">
                                                        <span className="text-white font-bold text-xs">₮</span>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-gray-300">Tether</div>
                                                        <div className="text-xs text-gray-400">USDT</div>
                                                    </div>
                                                </div>
                                                <div className="text-2xl font-bold text-white mb-1">
                                                    {multiBalance ? formatBalance(multiBalance.totals.usdt, 2) : formatBalance(balance?.usdt, 2)}
                                                </div>
                                                <div className="text-sm text-gray-300">
                                                    ≈ ${(parseFloat(multiBalance ? String(multiBalance.totals.usdt || 0) : String(balance?.usdt || 0))).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Section 3: Send Tokens */}
                        <div className="relative">
                            <div className="absolute -left-8 top-0 w-1 h-full bg-gradient-to-b from-green-500 via-green-500/50 to-transparent opacity-30"></div>
                            <div className="pl-8">
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-white mb-1">Send Tokens</h2>
                                        <p className="text-gray-300">Transfer your crypto assets to any address</p>
                                    </div>
                                </div>

                                {walletInfo?.managedWallet ? (
                                    <form onSubmit={handleSendTokens} className="space-y-6">
                                        {/* Recipient Address */}
                                        <div className="relative">
                                            <label className="block text-lg font-bold text-white mb-4">
                                                Where are you sending to? <span className="text-red-400">*</span>
                                            </label>
                                            <div className="relative group">
                                                <input
                                                    type="text"
                                                    placeholder="0x1234567890abcdef..."
                                                    value={sendForm.toAddress}
                                                    onChange={(e) => setSendForm((s) => ({ ...s, toAddress: e.target.value }))}
                                                    required
                                                    className="w-full p-4 text-lg rounded-2xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white placeholder-gray-400 font-mono transition-all duration-300"
                                                />
                                                <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-green-500/20 to-blue-500/20 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 -z-10 blur-xl"></div>
                                            </div>
                                            {faucetAddress && (
                                                <div className="mt-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSendForm((s) => ({ ...s, toAddress: faucetAddress }))}
                                                        className="text-sm text-green-400 hover:text-green-300 transition-colors duration-200"
                                                    >
                                                        Use Faucet Address (Testing)
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {/* Amount and Token Selection */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-3">
                                                <label className="block text-sm font-semibold text-gray-300">
                                                    How much?
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.000001"
                                                    placeholder="0.001"
                                                    value={sendForm.amount}
                                                    onChange={(e) => setSendForm((s) => ({ ...s, amount: e.target.value }))}
                                                    required
                                                    className="w-full p-4 rounded-xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white placeholder-gray-400 transition-all duration-200"
                                                />
                                            </div>

                                            <div className="space-y-3">
                                                <label className="block text-sm font-semibold text-gray-300">
                                                    Which token?
                                                </label>
                                                <select
                                                    value={sendForm.tokenType}
                                                    onChange={(e) => setSendForm((s) => ({ ...s, tokenType: e.target.value as SendForm["tokenType"] }))}
                                                    className="w-full p-4 rounded-xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white transition-all duration-200"
                                                >
                                                    <option value="ETH">Ethereum (ETH)</option>
                                                    <option value="USDC">USD Coin (USDC)</option>
                                                    <option value="USDT">Tether (USDT)</option>
                                                </select>
                                            </div>
                                        </div>

                                        {/* Network Selection */}
                                        <div className="space-y-3">
                                            <label className="block text-sm font-semibold text-gray-300">
                                                Which network?
                                            </label>
                                            <select
                                                value={sendForm.network}
                                                onChange={(e) => setSendForm((s) => ({ ...s, network: e.target.value }))}
                                                className="w-full p-4 rounded-xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white transition-all duration-200"
                                            >
                                                <option value="sepolia">Sepolia Testnet</option>
                                                <option value="base">Base</option>
                                                <option value="polygon-amoy">Polygon Amoy</option>
                                            </select>
                                        </div>

                                        {/* Send Button */}
                                        <div className="pt-4">
                                            <button
                                                type="submit"
                                                disabled={sending}
                                                className="w-full p-4 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                                            >
                                                {sending ? (
                                                    <>
                                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                        Sending Transaction...
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                        </svg>
                                                        Send Tokens
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-500/20 flex items-center justify-center">
                                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                        </div>
                                        <h3 className="text-xl font-bold text-white mb-2">Managed Wallet Required</h3>
                                        <p className="text-gray-300">You need a managed wallet to send tokens directly from this interface.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Section 4: Connected Wallets */}
                        {walletInfo?.connectedWallets?.length ? (
                            <div className="relative">
                                <div className="absolute -left-8 top-0 w-1 h-24 bg-gradient-to-b from-yellow-500/50 to-transparent opacity-30"></div>
                                <div className="pl-8">
                                    <div className="flex items-center gap-4 mb-8">
                                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center shadow-lg">
                                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-bold text-white mb-1">Connected Wallets</h2>
                                            <p className="text-gray-300">All wallets linked to your account</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {walletInfo.connectedWallets.map((wallet) => (
                                            <div key={wallet.id} className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${wallet.is_primary ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-gray-400 to-gray-600'
                                                            }`}>
                                                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                                            </svg>
                                                        </div>
                                                        <div>
                                                            <div className="text-sm text-gray-300">
                                                                {wallet.is_primary ? 'Primary Wallet' : 'Connected Wallet'}
                                                            </div>
                                                            <div className="font-mono text-white text-sm">{formatAddress(wallet.wallet_address)}</div>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => copyToClipboard(wallet.wallet_address)}
                                                        className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors duration-200"
                                                    >
                                                        <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                        </svg>
                                                    </button>
                                                </div>
                                                {wallet.chain_id && (
                                                    <div className="text-xs text-gray-400">
                                                        Chain ID: {wallet.chain_id}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {/* Section 5: Success State */}
                        <div className="relative">
                            <div className="absolute -left-8 top-0 w-1 h-24 bg-gradient-to-b from-green-500/50 to-transparent opacity-30"></div>
                            <div className="pl-8">
                                <div className="text-center">
                                    <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-2">Your Wallet is Ready</h3>
                                    <p className="text-gray-300 mb-6">Manage your crypto assets with confidence and security</p>
                                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20">
                                        <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                        <span className="text-sm font-medium text-green-300">Secured by Request Network</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </main>
    );
}