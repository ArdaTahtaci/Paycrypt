import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import { handleError } from "@/utils/errorHandler";
import { Loading } from "@/components/Loading";

type Stats = {
    totalInvoices: number;
    totalIncome: number; // ETH
    pendingPayments: number;
    paidInvoices: number;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export default function Dashboard() {
    const {
        user,
        isEmailUser,
        isWalletUser,
        isHybridUser,
        linkWalletToAccount,
    } = useAuth();

    const [stats, setStats] = useState<Stats>({
        totalInvoices: 0,
        totalIncome: 0,
        pendingPayments: 0,
        paidInvoices: 0,
    });

    const [totalPaidAmountInUSD, setTotalAmountInUSD] = useState<number>(0);


    const [isLoading, setIsLoading] = useState<boolean>(false);


    useEffect(() => {
        void fetchInvoiceStats();

        const fetchBalances = async () => {
            setIsLoading(true);
            try {
                const balanceRes = await axios.get<{ balance: { totals: { eth: number, usdc: number, usdt: number } } }>(`${API_BASE_URL}/wallet/balance-multi/${user?.connectedWallets[0].wallet_address}`);

                const totals = balanceRes.data?.balance?.totals ?? {};
                const eth = Number(totals.eth || 0);
                const usdc = Number(totals.usdc || 0);
                const usdt = Number(totals.usdt || 0);

                const totalPaid = eth * 2000 + usdc + usdt;
                setTotalAmountInUSD(totalPaid);

            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchBalances();

    }, []);

    async function fetchInvoiceStats() {
        try {
            const res = await axios.get<{ invoices: any[] }>(`${API_BASE_URL}/invoices`);
            const invoices = res.data?.invoices ?? [];

            const next: Stats = invoices.reduce<Stats>((acc, inv: any) => {
                acc.totalInvoices += 1;
                if (inv?.request_status === "paid") {
                    acc.paidInvoices += 1;
                    acc.totalIncome += Number(inv?.amount) * 2900;
                } else if (inv?.request_status === "pending") {
                    acc.pendingPayments += 1;
                }
                return acc;
            }, { totalInvoices: 0, totalIncome: 0, pendingPayments: 0, paidInvoices: 0 });

            // // const totalPaid = invoices.map((invoice) => Number(invoice.amount)).reduce((a, b) => a + b, 0);
            // const balanceRes = await axios.get<{ balance: { totals: { eth: number, usdc: number, usdt: number } } }>(`${API_BASE_URL}/wallet/balance-multi/${user?.connectedWallets[0].wallet_address}`);

            // const eth = Number(balanceRes.data?.balance.totals.eth ?? 0);
            // const usdc = Number(balanceRes.data?.balance.totals.usdc ?? 0);
            // const usdt = Number(balanceRes.data?.balance.totals.usdt ?? 0);

            // const totalPaid = eth * 2000 + usdc + usdt;

            // setTotalAmountInUSD(totalPaid);
            setStats(next);
        } catch (e) {
            handleError(e);
        }
    }



    async function onConnectWallet() {
        try {
            const r = await linkWalletToAccount();
            // linkWalletToAccount zaten user'ı yeniliyor ve toast basıyor
            if (r?.success) {
                // opsiyonel yeniden yükleme yok; context güncellendi
            }
        } catch (e) {
            handleError(e);
        }
    }

    // bazı alanlar backend’de mevcut: created_at, creator_type, managedWallet, primaryWallet
    const u: any = user;

    return (
        <main className="min-h-screen bg-gray-50">
            {/* Header Section */}
            <section
                aria-labelledby="dash-title"
                className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white py-16 lg:py-24 overflow-hidden"
            >
                {/* Background decorative elements */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full blur-3xl opacity-20" style={{ backgroundColor: '#00D4AA' }}></div>
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full blur-3xl opacity-10" style={{ backgroundColor: '#00D4AA' }}></div>
                </div>

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                        <div className="mb-8 lg:mb-0">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.15)' }}>
                                    <svg className="w-6 h-6" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                    </svg>
                                </div>
                                <span className="text-sm font-medium text-gray-300 uppercase tracking-wider">Dashboard</span>
                            </div>
                            <h1
                                id="dash-title"
                                className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4 text-white"
                            >
                                Welcome back, {u?.displayName || 'Creator'}! 👋
                            </h1>
                            <p className="text-xl text-gray-200 max-w-2xl leading-relaxed">
                                Manage your invoices, track payments, and grow your creator business with Web3 payments
                            </p>
                        </div>

                        {/* Quick Actions */}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Link
                                to="/invoices/create"
                                className="btn btn-primary px-6 py-3 text-lg font-semibold shadow-request hover:shadow-request-lg transition-all duration-200 flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                Create Invoice
                            </Link>
                            <Link
                                to="/invoices"
                                className="btn btn-secondary px-6 py-3 text-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                View Invoices
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Stats Cards Section */}
            <section
                aria-label="Statistics"
                className="py-8 lg:py-12 -mt-12 lg:-mt-20 relative z-10"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Total Income Card */}
                        <div className="card p-8 text-center group transition-all duration-300 hover:-translate-y-3 hover:shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
                            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', border: '1px solid rgba(0, 212, 170, 0.2)' }}>
                                <svg className="w-8 h-8" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                </svg>
                            </div>
                            <div className="text-3xl font-bold text-gray-600 mb-3 group-hover:scale-105 transition-transform duration-200">
                                {!isLoading ? totalPaidAmountInUSD.toFixed(2) + " USD" : <Loading />}
                            </div>
                            <div className="text-gray-600 font-medium text-sm uppercase tracking-wide">Total Income</div>
                            <div className="mt-3 h-1 w-12 mx-auto rounded-full transition-all duration-300 group-hover:w-16" style={{ backgroundColor: '#00D4AA' }}></div>
                        </div>

                        {/* Total Invoices Card */}
                        <div className="card p-8 text-center group transition-all duration-300 hover:-translate-y-3 hover:shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
                            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                                <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <div className="text-3xl font-bold text-gray-600 mb-3 group-hover:scale-105 transition-transform duration-200">
                                {stats.totalInvoices}
                            </div>
                            <div className="text-gray-600 font-medium text-sm uppercase tracking-wide">Invoices Created</div>
                            <div className="mt-3 h-1 w-12 mx-auto rounded-full bg-indigo-600 transition-all duration-300 group-hover:w-16"></div>
                        </div>

                        {/* Paid Invoices Card */}
                        <div className="card p-8 text-center group transition-all duration-300 hover:-translate-y-3 hover:shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
                            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.2)' }}>
                                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div className="text-3xl font-bold text-gray-600 mb-3 group-hover:scale-105 transition-transform duration-200">
                                {stats.paidInvoices}
                            </div>
                            <div className="text-gray-600 font-medium text-sm uppercase tracking-wide">Payments Received</div>
                            <div className="mt-3 h-1 w-12 mx-auto rounded-full bg-green-600 transition-all duration-300 group-hover:w-16"></div>
                        </div>

                        {/* Pending Payments Card */}
                        <div className="card p-8 text-center group transition-all duration-300 hover:-translate-y-3 hover:shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
                            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                                <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div className="text-3xl font-bold text-gray-600 mb-3 group-hover:scale-105 transition-transform duration-200">
                                {stats.pendingPayments}
                            </div>
                            <div className="text-gray-600 font-medium text-sm uppercase tracking-wide">Pending Payments</div>
                            <div className="mt-3 h-1 w-12 mx-auto rounded-full bg-amber-600 transition-all duration-300 group-hover:w-16"></div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Content Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 lg:pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Account Information Card */}
                    <section
                        aria-labelledby="account-info-title"
                        className="card p-8 bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', border: '1px solid rgba(0, 212, 170, 0.2)' }}>
                                <svg className="w-6 h-6" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <div>
                                <h2 id="account-info-title" className="text-2xl font-bold text-gray-900 mb-1">
                                    Account Information
                                </h2>
                                <p className="text-gray-600 text-sm">Your profile and account details</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {/* Account Type */}
                            <div className="flex items-center justify-between p-5 rounded-2xl bg-gray-100 border border-gray-200 hover:border-gray-300 transition-all duration-200">
                                <span className="text-gray-800 font-semibold">Account Type</span>
                                <div className="flex items-center gap-2">
                                    {isEmailUser && (
                                        <span className="px-4 py-2 rounded-full text-sm font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                                            📧 Email User
                                        </span>
                                    )}
                                    {isWalletUser && (
                                        <span className="px-4 py-2 rounded-full text-sm font-semibold border" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', color: '#00D4AA', borderColor: 'rgba(0, 212, 170, 0.3)' }}>
                                            🔗 Web3 User
                                        </span>
                                    )}
                                    {isHybridUser && (
                                        <span className="px-4 py-2 rounded-full text-sm font-semibold bg-purple-100 text-purple-800 border border-purple-200">
                                            ⚡ Hybrid User
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Email */}
                            {u?.email && (
                                <div className="flex items-center justify-between p-5 rounded-2xl bg-gray-100 border border-gray-200 hover:border-gray-300 transition-all duration-200">
                                    <span className="text-gray-800 font-semibold">Email</span>
                                    <span className="text-gray-900 font-medium">{u.email}</span>
                                </div>
                            )}

                            {/* Creator Type */}
                            {u?.creator_type && (
                                <div className="flex items-center justify-between p-5 rounded-2xl bg-gray-100 border border-gray-200 hover:border-gray-300 transition-all duration-200">
                                    <span className="text-gray-800 font-semibold">Creator Type</span>
                                    <span className="text-gray-900 font-medium capitalize">{u.creator_type}</span>
                                </div>
                            )}

                            {/* Member Since */}
                            <div className="flex items-center justify-between p-5 rounded-2xl bg-gray-100 border border-gray-200 hover:border-gray-300 transition-all duration-200">
                                <span className="text-gray-800 font-semibold">Member Since</span>
                                <span className="text-gray-900 font-medium">
                                    {u?.created_at ? new Date(u.created_at).toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    }) : "-"}
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* Payment Information Card */}
                    <section
                        aria-labelledby="payment-info-title"
                        className="card p-8 bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', border: '1px solid rgba(0, 212, 170, 0.2)' }}>
                                <svg className="w-6 h-6" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <div>
                                <h2 id="payment-info-title" className="text-2xl font-bold text-gray-900 mb-1">
                                    Payment Information
                                </h2>
                                <p className="text-gray-600 text-sm">Your wallet and payment details</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {/* Managed Wallet */}
                            {u?.managedWallet && (
                                <div className="p-6 rounded-2xl bg-gray-100 border border-gray-200 hover:border-gray-300 transition-all duration-200">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center">
                                            <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <span className="text-black font-semibold">Managed Wallet</span>
                                            <span className="ml-2 px-3 py-1 rounded-full text-xs font-semibold bg-gray-200 text-gray-700 border border-gray-300">
                                                FreelanceChain
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-black font-mono text-sm break-all bg-white p-3 rounded-lg border border-gray-200">{u.managedWallet}</p>
                                    <p className="text-black text-sm mt-3 font-medium">
                                        This wallet is managed by FreelanceChain. Invoice payments are received here.
                                    </p>
                                </div>
                            )}

                            {/* Connected Wallet */}
                            {u?.primaryWallet && (
                                <div className="p-6 rounded-2xl bg-gray-100 border border-gray-200 hover:border-gray-300 transition-all duration-200">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center">
                                            <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <span className="text-black font-semibold">Connected Wallet</span>
                                            <span className="ml-2 px-3 py-1 rounded-full text-xs font-semibold bg-black-700 text-black border border-gray-300">
                                                Personal
                                            </span>
                                        </div>
                                    </div>
                                    <p style={{ color: "#333" }} className=" font-mono text-sm break-all bg-white p-3 rounded-lg border border-gray-200">{u.primaryWallet}</p>
                                    <p className=" text-sm mt-3 font-medium" style={{ color: "#222" }}>
                                        Your personal wallet for direct Web3 transactions.
                                    </p>
                                </div>
                            )}

                            {/* Upgrade to Web3 */}
                            {isEmailUser && !u?.primaryWallet && (
                                <div className="p-8 rounded-2xl border-2 border-dashed transition-all duration-300 hover:border-solid hover:shadow-lg" style={{ borderColor: 'rgba(0, 212, 170, 0.3)', background: 'linear-gradient(135deg, rgba(0, 212, 170, 0.05), rgba(0, 212, 170, 0.02))' }}>
                                    <div className="text-center">
                                        <div className="w-20 h-20 mx-auto mb-6 rounded-3xl flex items-center justify-center transition-all duration-300 hover:scale-110" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', border: '2px solid rgba(0, 212, 170, 0.2)' }}>
                                            <svg className="w-10 h-10" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                            </svg>
                                        </div>
                                        <h3 className="text-2xl font-bold text-gray-900 mb-4">🚀 Upgrade to Web3</h3>
                                        <p className="text-gray-700 mb-6 leading-relaxed font-medium">
                                            Connect your personal wallet to unlock advanced features like direct transaction
                                            signing and full Web3 control. You will keep your existing account and payment history.
                                        </p>
                                        <div className="bg-white/60 rounded-xl p-4 mb-6 border border-gray-200/50">
                                            <p className="text-sm text-gray-600 leading-relaxed">
                                                <strong>Note:</strong> This will upgrade your account to hybrid mode. You can still use your managed
                                                wallet, and also sign with your personal wallet.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={onConnectWallet}
                                            className="btn btn-primary px-8 py-4 text-lg font-semibold shadow-request hover:shadow-request-lg transition-all duration-200 hover:scale-105"
                                        >
                                            Connect Wallet
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Request Network Features Section */}
                <section
                    aria-labelledby="request-title"
                    className="mt-12 card p-10 bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                    <div className="text-center mb-12">
                        <div className="flex items-center justify-center gap-4 mb-6">
                            <div className="w-16 h-16 rounded-3xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', border: '2px solid rgba(0, 212, 170, 0.2)' }}>
                                <svg className="w-8 h-8" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                </svg>
                            </div>
                            <div>
                                <h2 id="request-title" className="text-3xl font-bold text-gray-900 mb-2">
                                    Request Network Integration
                                </h2>
                                <p className=" text-lg font-medium text-gray-900" >
                                    Professional invoicing powered by blockchain technology
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8 mb-12">
                        <div className="text-center p-8 rounded-2xl bg-gradient-to-br from-white to-gray-50 border border-gray-200/50 group hover:shadow-lg hover:-translate-y-2 transition-all duration-300">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-3xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', border: '2px solid rgba(0, 212, 170, 0.2)' }}>
                                <svg className="w-10 h-10" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-4" style={{ color: "#555" }}> Professional Invoicing</h3>
                            <p className=" leading-relaxed" style={{ color: "#888" }}>
                                Create professional invoices secured on-chain with Request Network
                            </p>
                            <div className="mt-4 h-1 w-16 mx-auto rounded-full transition-all duration-300 group-hover:w-20" style={{ backgroundColor: '#00D4AA' }}></div>
                        </div>

                        <div className="text-center p-8 rounded-2xl bg-gradient-to-br from-white to-gray-50 border border-gray-200/50 group hover:shadow-lg hover:-translate-y-2 transition-all duration-300">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-3xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)', border: '2px solid rgba(99, 102, 241, 0.2)' }}>
                                <svg className="w-10 h-10 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-4" style={{ color: "#555" }}> Real-time Tracking</h3>
                            <p className="text-gray-600 leading-relaxed " style={{ color: "#888" }}>
                                Track payment status in real-time with blockchain transparency
                            </p>
                            <div className="mt-4 h-1 w-16 mx-auto rounded-full bg-indigo-600 transition-all duration-300 group-hover:w-20"></div>
                        </div>

                        <div className="text-center p-8 rounded-2xl bg-gradient-to-br from-white to-gray-50 border border-gray-200/50 group hover:shadow-lg hover:-translate-y-2 transition-all duration-300">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-3xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', border: '2px solid rgba(34, 197, 94, 0.2)' }}>
                                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-4" style={{ color: "#555" }}> PDF Generation</h3>
                            <p className="text-gray-600 leading-relaxed" style={{ color: "#888" }}>
                                Download professional PDF invoices for your records
                            </p>
                            <div className="mt-4 h-1 w-16 mx-auto rounded-full bg-green-600 transition-all duration-300 group-hover:w-20"></div>
                        </div>
                    </div>

                    <div className="text-center">
                        <Link
                            to="/invoices/create"
                            className="btn btn-primary px-10 py-5 text-xl font-semibold shadow-request hover:shadow-request-lg transition-all duration-200 inline-flex items-center gap-3 hover:scale-105"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Create Your First Invoice
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}
