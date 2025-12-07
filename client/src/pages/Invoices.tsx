import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import type { InvoiceListItem, InvoiceStatus } from "@/types/invoiceList";
import { convertByCurrency, getEthPrice } from "@/utils/getEthPrice";

const API_BASE = "http://localhost:3000";

function statusColor(s: InvoiceStatus | string) {
    switch (s) {
        case "created": return "#6b7280";
        case "pending": return "#f59e0b";
        case "paid": return "#10b981";
        case "overpaid": return "#8b5cf6";
        default: return "#6b7280";
    }
}
// function statusIcon(s: InvoiceStatus | string) {
//     switch (s) {
//         case "created": return "📄";
//         case "pending": return "⏳";
//         case "paid": return "✅";
//         case "overpaid": return "💰";
//         default: return "📄";
//     }
// }

function explorerBase(network?: string) {
    switch ((network || "").toLowerCase()) {
        case "base": return "https://basescan.org";
        case "optimism": return "https://optimistic.etherscan.io";
        case "arbitrum": return "https://arbiscan.io";
        case "polygon": return "https://polygonscan.com";
        default: return "https://etherscan.io";
    }
}

export default function Invoices() {
    const [invoices, setInvoices] = useState<InvoiceListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [ethUsd, setEthUsd] = useState<number | undefined>(undefined);

    // load ETH price once
    useEffect(() => {
        getEthPrice().then(setEthUsd).catch(() => setEthUsd(undefined));
    }, []);

    useEffect(() => {
        fetchInvoices();
    }, []);

    const fetchInvoices = async () => {
        try {
            const res = await axios.get<{ invoices: InvoiceListItem[] }>(`${API_BASE}/invoices`);
            setInvoices(res.data?.invoices ?? []);
        } catch (e) {
            console.error("Failed to fetch invoices:", e);
            toast.error("Failed to load invoices");
        } finally {
            setLoading(false);
        }
    };

    const refreshPaymentStatus = async (invoiceId: string) => {
        try {
            const res = await axios.get<{ status: InvoiceStatus; balance?: string | number }>(
                `${API_BASE}/invoices/${invoiceId}/status`
            );
            setInvoices((prev) =>
                prev.map((inv) =>
                    inv.id === invoiceId
                        ? { ...inv, request_status: res.data.status, /* optional: balance: res.data.balance */ }
                        : inv
                )
            );
            toast.success("Payment status updated");
        } catch (e) {
            console.error("Failed to refresh status:", e);
            toast.error("Failed to refresh payment status");
        }
    };

    const downloadPDF = async (invoiceId: string, invoiceNumber: string) => {
        try {
            const res = await axios.get(`${API_BASE}/invoices/${invoiceId}/pdf`, { responseType: "blob" });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement("a");
            a.href = url;
            a.setAttribute("download", `invoice-${invoiceNumber}.pdf`);
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            toast.success("PDF downloaded successfully");
        } catch (e) {
            console.error("Failed to download PDF:", e);
            toast.error("Failed to download PDF");
        }
    };

    const handleDelete = async (invoiceId: string) => {
        try {
            const res = await axios.delete<{ success: boolean }>(`${API_BASE}/invoices/${invoiceId}`);
            if (res.data?.success) {
                await fetchInvoices();
            } else {
                toast.error("Delete failed");
            }
        } catch (e) {
            toast.error("Delete failed");
        }
    };

    const empty = useMemo(() => invoices.length === 0, [invoices.length]);

    if (loading) {
        return (
            <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-purple-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center animate-pulse">
                        <svg className="w-10 h-10 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Loading Invoices</h2>
                    <p className="text-gray-600">Fetching your professional invoices...</p>
                    <div className="mt-6 w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full animate-pulse"></div>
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
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-12">
                        <div className="mb-8 lg:mb-0">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.15)', border: '2px solid rgba(0, 212, 170, 0.3)' }}>
                                    <svg className="w-6 h-6" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <span className="text-sm font-medium text-gray-300 uppercase tracking-wider">Invoice Management</span>
                            </div>
                            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 tracking-tight">
                                Your<br />
                                <span className="bg-gradient-to-r from-green-400 via-green-300 to-green-500 bg-clip-text text-transparent">
                                    Invoices
                                </span>
                            </h1>
                            <p className="text-xl text-gray-200 max-w-2xl leading-relaxed">
                                Manage your professional invoices powered by Request Network blockchain technology
                            </p>
                        </div>

                        {/* Quick Actions */}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Link
                                to="/invoices/create"
                                className="btn btn-primary px-8 py-4 text-lg font-semibold shadow-request hover:shadow-request-lg transition-all duration-200 flex items-center justify-center gap-3 hover:scale-105"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                Create Invoice
                            </Link>
                            <button
                                type="button"
                                onClick={fetchInvoices}
                                className="btn btn-secondary px-6 py-4 text-lg font-semibold transition-all duration-200 flex items-center justify-center gap-3 hover:scale-105"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                Refresh All
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 pb-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {empty ? (
                        /* Empty State */
                        <div className="text-center py-16">
                            <div className="max-w-md mx-auto">
                                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-xl">
                                    <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-4">No Invoices Yet</h3>
                                <p className="text-lg text-gray-300 mb-6 leading-relaxed">
                                    Create your first professional invoice to start getting paid with blockchain technology
                                </p>
                                <Link
                                    to="/invoices/create"
                                    className="inline-flex items-center gap-3 px-6 py-3 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold text-base shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                    Create Your First Invoice
                                </Link>
                            </div>
                        </div>
                    ) : (
                        /* Invoice Grid */
                        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
                            {invoices.map((inv) => {
                                const badgeColor = statusColor(inv.request_status);
                                const usd = convertByCurrency(inv.amount, inv.currency_symbol, {
                                    ethUsd,
                                    fallbackEthUsd: 4500,
                                });

                                const paidUnits =
                                    inv.paid_amount != null && inv.currency_decimals != null
                                        ? Number(inv.paid_amount) / 10 ** Number(inv.currency_decimals)
                                        : undefined;

                                const explorer = explorerBase(inv.network);
                                const isPaid = inv.request_status === 'paid' || inv.request_status === 'overpaid';

                                return (
                                    <div key={inv.id} className="relative group">
                                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-green-400/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                                        <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">

                                            {/* Invoice Header */}
                                            <div className="flex items-start justify-between mb-5">
                                                <div>
                                                    <h3 className="text-xl font-bold text-gray-900 mb-2" style={{ color: "#333" }}>{inv.number}</h3>
                                                    <div className="text-sm text-gray-600 space-y-1">
                                                        <div  style={{ color: "#999" }}>Created {new Date(inv.created_at).toLocaleDateString()}</div>
                                                        {inv.due_date && <div  style={{ color: "#999" }}>Due {new Date(inv.due_date).toLocaleDateString()}</div>}
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end gap-2">
                                                    <span
                                                        className="inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-bold"
                                                        style={{
                                                            backgroundColor: `${badgeColor}15`,
                                                            color: badgeColor,
                                                            border: `2px solid ${badgeColor}30`
                                                        }}
                                                    >
                                                       {(inv.request_status || "DRAFT").toUpperCase()}
                                                    </span>
                                                    {inv.paid_at && (
                                                        <div className="text-xs text-green-600 font-medium">
                                                            Paid {new Date(inv.paid_at).toLocaleDateString()}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Amount Display */}
                                            <div className="text-center mb-6 p-5 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200">
                                                <div className="text-3xl font-black text-gray-900 mb-2" style={{ fontFamily: 'ui-monospace, monospace' }}>
                                                    ${usd.toFixed(2)}
                                                </div>
                                                <div className="text-base text-gray-900 mb-1">USD</div>
                                                {inv.currency_symbol && (
                                                    <div className="text-sm text-gray-800">
                                                        {inv.amount} {inv.currency_symbol} on {inv.network}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Service Information */}
                                            <div className="space-y-3 mb-5">
                                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                                    <div className="text-sm text-gray-600 mb-1">Service Type</div>
                                                    <div className="font-semibold text-gray-300">
                                                        {inv.service_type ?? inv.serviceType ?? "General Service"}
                                                    </div>
                                                </div>

                                                {isPaid && paidUnits !== undefined && (
                                                    <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                                                        <div className="text-sm text-green-600 mb-1">Amount Paid</div>
                                                        <div className="font-bold text-green-800">
                                                            {paidUnits.toFixed(6)} {inv.currency_symbol}
                                                        </div>
                                                    </div>
                                                )}

                                                {inv.network && (
                                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                                                        <div className="text-sm text-gray-600 mb-1">Network</div>
                                                        <div className="font-semibold capitalize flex items-center gap-2">
                                                            <img 
                                                                src="/base-icon.png"
                                                                alt={inv.network}
                                                                className="w-5 h-5 object-contain"
                                                            />
                                                            <span style={{color:"#ccc"}}>
                                                                {inv.network}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Payment Link */}
                                            {inv.paymentLink && (
                                                <div className="mb-5 p-3 rounded-xl bg-green-50 border border-green-200">
                                                    <div className="text-sm text-green-600 mb-2 font-semibold">💳 Payment Link</div>
                                                    <div className="flex gap-2">
                                                        <input
                                                            readOnly
                                                            style={{color:"#333"}}
                                                            value={inv.paymentLink}
                                                            className="flex-1 px-3 py-2 text-sm bg-white border border-green-200 rounded-lg font-mono"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(inv.paymentLink!);
                                                                toast.success("Payment link copied!");
                                                            }}
                                                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200 text-sm font-semibold"
                                                        >
                                                            Copy
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Transaction Hash */}
                                            {inv.payment_tx_hash && (
                                                <div className="mb-5 p-3 rounded-xl bg-green-50 border border-green-200">
                                                    <div className="text-sm text-green-600 mb-2 font-semibold">🔗 Transaction</div>
                                                    <a
                                                        href={`${explorer}/tx/${inv.payment_tx_hash}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-sm text-green-800 font-mono hover:text-green-600 transition-colors duration-200 break-all"
                                                    >
                                                        {inv.payment_tx_hash}
                                                    </a>
                                                </div>
                                            )}

                                            {/* Action Buttons */}
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => refreshPaymentStatus(inv.id)}
                                                    className="p-2.5 rounded-xl bg-gray-100 text-gray-800 hover:bg-gray-200 transition-all duration-200 text-sm font-medium flex items-center justify-center gap-2"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                    </svg>
                                                    Refresh
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => downloadPDF(inv.id, inv.number)}
                                                    className="p-2.5 rounded-xl bg-green-100 text-green-800 hover:bg-green-200 transition-all duration-200 text-sm font-medium flex items-center justify-center gap-2"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                    PDF
                                                </button>
                                                {(inv.payment_tx_hash || inv.payment_address) && (
                                                    <a
                                                        href={
                                                            inv.payment_tx_hash
                                                                ? `${explorer}/tx/${inv.payment_tx_hash}`
                                                                : `${explorer}/address/${inv.payment_address}`
                                                        }
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-2.5 rounded-xl bg-gray-100 text-gray-800 hover:bg-gray-200 transition-all duration-200 text-sm font-medium flex items-center justify-center gap-2"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                        </svg>
                                                        Explorer
                                                    </a>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(inv.id)}
                                                    className="p-2.5 rounded-xl bg-red-100 text-red-800 hover:bg-red-200 transition-all duration-200 text-sm font-medium flex items-center justify-center gap-2"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                    Delete
                                                </button>
                                            </div>

                                            {/* Request Network ID */}
                                            {inv.request_id && (
                                                <div className="mt-4 pt-4 border-t border-gray-200">
                                                    <div className="text-xs text-gray-900 mb-1">Request Network ID</div>
                                                    <code className="text-xs text-gray-900 font-mono break-all bg-gray-100 px-2 py-1 rounded">
                                                        {inv.request_id}
                                                    </code>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}
