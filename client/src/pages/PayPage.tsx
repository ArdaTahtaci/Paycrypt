import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useWallet } from "@/context/WalletContext";
import { handleError } from "@/utils/errorHandler";
import { convertByCurrency, getEthPrice } from "@/utils/getEthPrice";
import type { PaymentParams, PaymentInstructions } from "@/types/payment";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export default function PayPage() {
    const { requestId = "" } = useParams<{ requestId: string }>();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [paymentParams, setPaymentParams] = useState<PaymentParams | null>(null);
    const [paymentInstructions, setPaymentInstructions] = useState<PaymentInstructions | null>(null);
    const [isPaidLocal, setIsPaidLocal] = useState(false);

    const [ethUsd, setEthUsd] = useState<number | undefined>(undefined);


    const { isConnected, address, chainId, connectWallet, disconnectWallet, makePaymentBaseMainnet } = useWallet();

    // === Data fetchers ===
    const fetchPaymentParams = async () => {
        try {
            setLoading(true);
            const res = await axios.get<PaymentParams>(`${API_BASE_URL}/payments/${requestId}/params`);
            setPaymentParams(res.data);
            setError(null);
        } catch (e: any) {
            if (e?.response?.status === 410) setError("This payment request has expired.");
            else if (e?.response?.status === 404) setError("Payment request not found.");
            else setError("Failed to load payment information.");
        } finally {
            setLoading(false);
        }
    };

    const fetchPaymentInstructions = async () => {
        try {
            const res = await axios.get<PaymentInstructions>(`${API_BASE_URL}/payments/${requestId}/instructions`);
            setPaymentInstructions(res.data);
        } catch {
            // optional – params ile devam edebilir
        }
    };

    useEffect(() => {
        setError(null);
        setPaymentParams(null);
        setPaymentInstructions(null);
        setIsPaidLocal(false);
        fetchPaymentParams();
        fetchPaymentInstructions();
    }, [requestId]);

    useEffect(() => {
        getEthPrice().then(setEthUsd).catch(() => setEthUsd(undefined));
    }, []);


    // === Derived helpers ===
    const isServerPaid =
        paymentParams?.status === "paid";

    // === Actions ===
    const onPay = async () => {
        if (!paymentParams) return;

        // Şimdilik tek-adımlı ödeme fonksiyonumuz Base mainnet'e özel.
        const net = paymentParams.network ?? (paymentParams.chainId === 8453 ? "base" : undefined);
        if (net !== "base") {
            toast.error("This payment currently supports Base network only.");
            return;
        }

        if (!paymentInstructions?.transactions?.length) {
            toast.error("Payment instructions are missing.");
            return;
        }

        try {
            const txHash = await makePaymentBaseMainnet({ instructions: paymentInstructions });

            if (txHash) {
                toast.loading('Confirming on-chain payment…', { id: 'status-check' });
                await axios.put(`http://localhost:3000/payments/${paymentParams.requestId}/update`, { status: 'paid' });
                toast.success('Payment confirmed!', { id: 'status-check' });
                setIsPaidLocal(true);


                await fetchPaymentParams();

            }
        } catch (err: any) {
            handleError(err);
            toast.error(`Payment failed: ${err?.message ?? "Unknown error"}`);
        }
    };

    // === UI states ===
    if (loading) {
        return (
            <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center animate-pulse">
                        <svg className="w-10 h-10 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4a2 2 0 104 0m-4 0a2 2 0 104 0" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Loading Payment</h2>
                    <p className="text-gray-600">Fetching secure payment information...</p>
                    <div className="mt-6 w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full animate-pulse"></div>
                    </div>
                </div>
            </main>
        );
    }

    if (error) {
        return (
            <main className="min-h-screen bg-gradient-to-br from-red-50 via-white to-red-50 flex items-center justify-center p-4">
                <div className="max-w-md w-full">
                    <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 border border-red-200/50 shadow-2xl text-center">
                        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center">
                            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Payment Error</h2>
                        <p className="text-gray-600 mb-8">{error}</p>
                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="w-full p-4 rounded-2xl bg-gradient-to-r from-gray-500 to-gray-600 text-white font-semibold hover:scale-105 transition-all duration-200"
                        >
                            Go Back
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    if (!paymentParams) {
        return (
            <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center">
                        <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Unavailable</h2>
                    <p className="text-gray-600">Payment information is not available.</p>
                </div>
            </main>
        );
    }

    if (isServerPaid || isPaidLocal) {
        return (
            <main className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50 flex items-center justify-center p-4">
                <div className="max-w-3xl w-full">
                    <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 border border-green-200/50 shadow-2xl text-center">
                        <div className="w-24 h-24 mx-auto mb-8 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center animate-bounce">
                            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h1 className="text-4xl font-bold  mb-6" style={{ color: "#333" }}>Payment Successful! 🎉</h1>
                        <p className="text-lg text-gray-600 mb-8" style={{ color: "#666" }}>Your payment has been processed successfully on the blockchain.</p>

                        <div className="bg-gray-50 rounded-2xl p-6 space-y-4 text-left">
                            <div className="flex justify-between items-center">
                                <span className="font-semibold text-gray-700">Invoice:</span>
                                <span className="text-gray-600">{paymentParams.invoiceNumber}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="font-semibold text-gray-700">Amount:</span>
                                <span className="text-2xl font-bold text-green-600">{paymentParams.amount} {paymentParams.currency}</span>
                            </div>
                            <div className="flex justify-between items-start">
                                <span className="font-semibold text-gray-700">Description:</span>
                                <span className="text-gray-600 text-right max-w-xs">{paymentParams.description}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="font-semibold text-gray-700">Request ID:</span>
                                <code className="text-sm  px-2 py-1 rounded font-mono" style={{ color: "#eee" }}>{requestId}</code>
                            </div>
                        </div>

                        <div className="mt-8 p-4 bg-green-50 border border-green-200 rounded-2xl">
                            <div className="flex items-center justify-center gap-2">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="text-sm font-medium text-green-800">Secured by Request Network</span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen relative overflow-hidden">
            {/* Dynamic Background - Green + Dark Theme */}
            <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black">
                <div className="absolute inset-0 bg-gradient-to-t from-transparent via-green-900/10 to-transparent"></div>
                {/* Floating orbs - Green theme */}
                <div className="absolute top-20 left-20 w-96 h-96 rounded-full blur-3xl opacity-15 animate-pulse" style={{ backgroundColor: '#00D4AA' }}></div>
                <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full blur-3xl opacity-10 animate-pulse" style={{ backgroundColor: '#00D4AA', animationDelay: '2s' }}></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl opacity-5" style={{ backgroundColor: '#00D4AA' }}></div>
            </div>

            {/* Header Section */}
            <div className="relative z-10 pt-8 pb-12">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-8">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                            </div>
                            <span className="text-white font-medium">Secure Payment</span>
                        </div>

                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 tracking-tight">
                            Complete<br />
                            <span className="bg-gradient-to-r from-green-400 via-green-300 to-green-500 bg-clip-text text-transparent">
                                Payment
                            </span>
                        </h1>

                        <p className="text-xl text-gray-200 max-w-2xl mx-auto leading-relaxed">
                            Secure blockchain payment powered by Request Network
                        </p>
                    </div>
                </div>
            </div>

            {/* Main Payment Interface - Vertical Flow */}
            <div className="relative z-10 pb-20">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="space-y-8">

                        {/* Step 1: Payment Amount */}
                        <div className="relative group">
                            <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-green-400/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                            <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold  mb-1" style={{ color: "#333" }}>Payment Amount</h2>
                                        <p className="text-sm " style={{ color: "#999" }}>Total amount due</p>
                                    </div>
                                </div>

                                {/* Amount Display */}
                                <div className="text-center mb-6">
                                    <div className="text-4xl md:text-5xl font-black text-gray-900 mb-2" style={{ fontFamily: 'ui-monospace, monospace' }}>
                                        {paymentParams.amount}
                                    </div>
                                    <div className="text-xl font-bold  mb-3" style={{ color: "#888" }}>{paymentParams.currency}</div>
                                    <div className="text-base text-gray-500">
                                        ≈ ${convertByCurrency(
                                            paymentParams.amount,
                                            paymentParams.currency,
                                            { ethUsd, fallbackEthUsd: 4500 }
                                        ).toFixed(2)} USD
                                    </div>
                                    <div className="h-0.5 w-24 mx-auto mt-3 rounded-full" style={{ backgroundColor: '#00D4AA' }}></div>
                                </div>

                                {/* Network & Status */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                        <div className="text-sm text-gray-600 mb-1">Network</div>
                                        <div className="font-semibold text-gray-900 capitalize" style={{ color: "#eee" }}>
                                            {paymentParams.network ?? (paymentParams.chainId ? `Chain ID: ${paymentParams.chainId}` : "—")}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                        <div className="text-sm text-gray-600 mb-1">Status</div>
                                        <div className="font-semibold text-green-600 uppercase">
                                            {(paymentParams.status ?? "created")}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Step 2: Invoice Details */}
                        <div className="relative group">
                            <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-green-400/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                            <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center shadow-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 mb-1" style={{ color: "#333" }}>Invoice Details</h2>
                                        <p className="text-sm text-gray-600 " style={{ color: "#999" }}>Service information</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                        <div className="text-sm text-gray-600 mb-1">Description</div>
                                        <div className="text-gray-900 leading-relaxed" style={{ color: "#eee" }}>{paymentParams.description}</div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                            <div className="text-sm text-gray-600 mb-1">Invoice Number</div>
                                            <div className="font-semibold text-gray-900" style={{ color: "#eee" }}>{paymentParams.invoiceNumber}</div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                            <div className="text-sm text-gray-600 mb-1">Due Date</div>
                                            <div className="font-semibold text-gray-900" style={{ color: "#eee" }}>
                                                {paymentParams.dueDate ? new Date(paymentParams.dueDate).toLocaleDateString() : "No due date"}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                        <div className="text-sm text-gray-600 mb-1">Payment Address</div>
                                        <code className="text-sm px-2 py-1 rounded font-mono break-all">{paymentParams.payee}</code>
                                    </div>

                                    {(paymentParams.fiat?.price_source || paymentParams.fiat?.locked_exchange_rate) && (
                                        <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                                            <div className="text-sm text-green-600 mb-1">Fiat Rate Lock</div>
                                            <div className="text-sm text-green-800">
                                                {paymentParams.fiat?.price_source && <span>Source: <strong>{paymentParams.fiat.price_source}</strong></span>}
                                                {paymentParams.fiat?.locked_exchange_rate && (
                                                    <span> • Rate: <strong>${Number(paymentParams.fiat.locked_exchange_rate).toFixed(2)}/{paymentParams.currency}</strong></span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {paymentParams.price_lock_expiry && (
                                        <div className="p-3 rounded-xl bg-yellow-50 border border-yellow-200">
                                            <div className="text-sm text-yellow-600 mb-1">Price Lock Expires</div>
                                            <div className="text-sm text-yellow-800 font-medium">
                                                {new Date(paymentParams.price_lock_expiry).toLocaleString()}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Step 3: Customer Information */}
                        <div className="relative group">
                            <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-green-400/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                            <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 mb-1" style={{ color: "#333" }}>Customer Information</h2>
                                        <p className="text-sm text-gray-600" style={{ color: "#999" }}>Required for payment processing</p>
                                    </div>
                                </div>

                                <form className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                                            Full Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            name="name"
                                            placeholder="John Doe"
                                            required
                                            style={{ color: "#333" }}
                                            className="w-full p-3 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-0 bg-white/50 backdrop-blur-sm transition-all duration-200"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                                            Country <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            style={{ color: "#333" }}
                                            name="country"
                                            placeholder="United States"
                                            required
                                            className="w-full p-3 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-0 bg-white/50 backdrop-blur-sm transition-all duration-200"
                                        />
                                    </div>
                                </form>
                            </div>
                        </div>

                        {/* Step 4: Wallet Connection & Payment */}
                        <div className="relative group">
                            <div className="absolute inset-0 bg-gradient-to-r from-green-500/15 to-green-400/15 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                            <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 mb-1" style={{ color: "#333" }}>Complete Payment</h2>
                                        <p className="text-sm text-gray-600" style={{ color: "#666" }}>Connect your wallet and pay securely</p>
                                    </div>
                                </div>

                                {isConnected ? (
                                    <div className="space-y-4 mb-6">
                                        <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                                            <div className="flex items-center gap-2 mb-2">
                                                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span className="text-sm font-medium text-green-800">Wallet Connected</span>
                                            </div>
                                            <div className="text-xs text-green-700 font-mono break-all">{address}</div>
                                            <div className="text-xs text-green-700 mt-1">Chain ID: {chainId}</div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={disconnectWallet}
                                            className="w-full p-3 rounded-xl border-2 border-gray-200 text-gray-600 font-medium hover:border-gray-300 hover:bg-gray-50 transition-all duration-200"
                                            style={{ color: "#333" }}
                                        >
                                            Disconnect Wallet
                                        </button>
                                    </div>
                                ) : (
                                    <div className="mb-6">
                                        <button
                                            type="button"
                                            onClick={connectWallet}
                                            className="w-full p-4 rounded-2xl bg-gradient-to-r from-gray-600 to-gray-700 text-white font-semibold text-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
                                        >
                                            Connect Wallet
                                        </button>
                                    </div>
                                )}

                                {/* Payment Button */}
                                <button
                                    type="button"
                                    onClick={onPay}
                                    disabled={!isConnected}
                                    className="w-full p-4 rounded-2xl bg-gradient-to-r from-green-500 to-green-600 text-white font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3 mb-4"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                    Complete Payment
                                </button>

                                <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                                    <div className="flex items-center gap-2">
                                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                        <span className="text-xs font-medium text-green-800">Secured by Request Network</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="relative z-10 pb-8">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20">
                            <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            <span className="text-white text-sm font-medium">Powered by Request Network • Secure Blockchain Payments</span>
                        </div>
                        <p className="text-gray-400 text-xs mt-2">Request ID: <code className="bg-white/10 px-1 py-0.5 rounded font-mono">{requestId}</code></p>
                    </div>
                </div>
            </div>
        </main>
    );
}
