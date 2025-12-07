import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import type { CreateInvoiceForm, NetworkKey, CurrencyKey, ServiceType } from "@/types/invoice";
import { handleError } from "@/utils/errorHandler";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

// Ağ → desteklenen para birimleri
const NETWORK_CURRENCIES: Record<NetworkKey, CurrencyKey[]> = {
    base: ["ETH", "USDC", "USDT"],
    optimism: ["ETH", "USDC", "USDT"],
    arbitrum: ["ETH", "USDC", "USDT"],
    polygon: ["MATIC", "USDC", "USDT"], // Polygon’da yerel coin MATIC
};

const SERVICE_TYPES: ServiceType[] = [
    "Sponsorship",
    "Advertising",
    "Affiliate Commission",
    "Subscription",
    "Donations & Tips",
    "Other",
];

export default function CreateInvoice() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState<CreateInvoiceForm>({
        amount: "",
        currency: "USDC",
        network: "base",
        description: "",
        serviceType: "",
        dueDate: "",
        useV2: true,
    });

    // amount girişini sayı + tek nokta ile sınırla
    const onAmountChange = (value: string) => {
        const sanitized = value.replace(/[^0-9.]/g, "");
        const [i, d] = sanitized.split(".");
        setForm((s) => ({ ...s, amount: d !== undefined ? `${i}.${d}` : i }));
    };

    const onChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;

        if (name === "amount") return onAmountChange(value);

        if (name === "network") {
            const nextNet = value as NetworkKey;
            const allowed = NETWORK_CURRENCIES[nextNet];
            setForm((s) => ({
                ...s,
                network: nextNet,
                currency: allowed.includes(s.currency) ? s.currency : allowed[0],
            }));
            return;
        }

        setForm((s) => ({ ...s, [name]: value }));
    };

    const getAvailableCurrencies = (): CurrencyKey[] => NETWORK_CURRENCIES[form.network];

    const submit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!form.serviceType) {
            toast.error("Please select a service type");
            return;
        }
        if (!form.amount) {
            toast.error("Amount is required");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                amount: form.amount,
                currency: form.currency,     // backend normalize + mapping yapıyor
                network: form.network,       // backend normalize + mapping yapıyor
                description: form.description,
                serviceType: form.serviceType,
                useV2: true,
                dueDate:
                    form.dueDate
                        ? new Date(form.dueDate + "T00:00:00Z").toISOString()
                        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                // paymentCurrencyId göndermiyoruz — backend kendi hesaplıyor
            };

            const res = await axios.post(`${API_BASE_URL}/invoices`, payload);
            if (res.data?.success) {
                toast.success("Invoice created successfully");
                navigate("/invoices");
            } else {
                toast.error("Failed to create invoice");
            }
        } catch (err) {
            handleError(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen relative overflow-hidden">
            {/* Dynamic Background */}
            <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black">
                <div className="absolute inset-0 bg-gradient-to-t from-transparent via-green-900/10 to-transparent"></div>
                {/* Floating orbs */}
                <div className="absolute top-20 left-20 w-96 h-96 rounded-full blur-3xl opacity-20 animate-pulse" style={{ backgroundColor: '#00D4AA' }}></div>
                <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full blur-3xl opacity-15 animate-pulse" style={{ backgroundColor: '#6366f1', animationDelay: '2s' }}></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl opacity-5" style={{ backgroundColor: '#00D4AA' }}></div>
            </div>

            {/* Floating Header */}
            <div className="relative z-10 pt-8 pb-16">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Breadcrumb */}
                    <div className="flex items-center gap-2 mb-8 text-gray-300">
                        <span className="text-sm">Dashboard</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                        <span className="text-sm text-gray-100">Create Invoice</span>
                    </div>

                    {/* Hero Section */}
                    <div className="text-center mb-16">
                        <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-8">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#00D4AA' }}>
                                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                </svg>
                            </div>
                            <span className="text-white font-medium">Request Network Powered</span>
                        </div>

                        <h1 className="text-6xl md:text-7xl lg:text-8xl font-black text-white mb-6 tracking-tight">
                            Create<br />
                            <span className="bg-gradient-to-r from-green-400 via-green-300 to-green-500 bg-clip-text text-transparent">
                                Invoice
                            </span>
                        </h1>

                        <p className="text-xl text-gray-200 max-w-2xl mx-auto leading-relaxed">
                            Professional blockchain invoicing that gets you paid faster
                        </p>
                    </div>
                </div>
            </div>

            {/* Main Form Container */}
            <div className="relative z-10 pb-20">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <form onSubmit={submit}>
                        {/* Progressive Form Layout */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                            {/* Left Column - Amount & Network */}
                            <div className="lg:col-span-2 space-y-8">

                                {/* Amount Card - Minimalist Apple Style */}
                                <div className="relative group">
                                    <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                                    <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl">
                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-lg">
                                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                                </svg>
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-bold mb-1" style={{ color: "#333" }}>Invoice Amount</h2>
                                                <p className="text-sm text-gray-600" style={{ color: "#666" }}>How much are you charging?</p>
                                            </div>
                                        </div>

                                        {/* Cleaner Amount Input */}
                                        <div className="relative mb-6">
                                            <div className="text-center">
                                                <div className="text-sm font-medium text-gray-900 mb-2">{form.currency}</div>
                                                <input
                                                
                                                    name="amount"
                                                    inputMode="decimal"
                                                    placeholder="0.00"
                                                    value={form.amount}
                                                    onChange={onChange}
                                                    required
                                                    className="w-full text-center text-4xl md:text-5xl font-black text-gray-900 bg-transparent border-none outline-none placeholder-gray-600"
                                                    style={{ fontFamily: 'ui-monospace, monospace',color:"#666" }}
                                                />
                                                <div className="h-0.5 w-24 mx-auto mt-3 rounded-full" style={{ backgroundColor: '#00D4AA' }}></div>
                                            </div>
                                        </div>

                                        {/* Network & Currency Selection */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {/* Network Selector */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-900 mb-4">Blockchain Network</label>
                                                                                                <div className="grid grid-cols-2 gap-3" >
                                                    {[
                                                        { value: 'base', label: 'Base', color: '#0052ff', emoji: <img 
                                                                src="/base-icon.png"
                                                                className="w-8 h-8 object-contain"
                                                                style={{clipPath: "inset(15%)",objectFit:"cover"}}
                                                            />, disabled: false },
                                                        { value: 'optimism', label: 'Optimism', color: '#ff0420', emoji:<img src="/op-icon.png" className="w-6 h-6"/>, disabled: true },
                                                        { value: 'arbitrum', label: 'Arbitrum', color: '#28a0f0', emoji:<img src="/arb-icon.png" className="w-6 h-6"/>, disabled: true },
                                                        { value: 'polygon', label: 'Polygon', color: '#8247e5', emoji: <img src="/polygon-icon.png" className="w-6 h-6"/>, disabled: true }
                                                    ].map((network) => (
                                                        <label key={network.value} className={`relative cursor-pointer bg-gray-300/5 rounded-2xl ${network.disabled ? 'opacity-70 cursor-not-allowed' : ''}`}>
                                                            <input
                                                                type="radio"
                                                                name="network"
                                                                value={network.value}
                                                                checked={form.network === network.value}
                                                                onChange={onChange}
                                                                disabled={network.disabled}
                                                                className="sr-only"
                                                            />
                                                            <div className={`p-4 rounded-2xl border-2 transition-all duration-200 ${network.disabled ? 'border-gray-300 bg-gray-100 cursor-not-allowed' : 'hover:scale-105'} ${form.network === network.value && !network.disabled
                                                                ? 'border-green-500 bg-green-50 shadow-lg'
                                                                : network.disabled ? 'border-gray-300 bg-gray-100' : 'border-gray-200 bg-white hover:border-gray-300'
                                                                }`}>
                                                                <div className="text-center">
                                                                    <div style={{display:"flex",justifyContent:"center"}}>
                                                                    <span className={`text-5xl mb-2 block text-center ${network.disabled ? 'opacity-50' : ''}`}>{network.emoji}</span>

                                                                    </div>
                                                                    <div className={`text-sm font-semibold ${network.disabled ? 'text-gray-500' : 'text-gray-900'}`}>
                                                                        {network.label}
                                                                        {network.disabled ? <div className="text-xs text-gray-400 mt-1">Coming soon</div> : <div style={{visibility: "hidden"}}>sd</div>}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Currency Selector */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-900 mb-4">Payment Currency</label>
                                                <div className="space-y-2">
                                                    {getAvailableCurrencies().map((currency) => (
                                                        <label key={currency} className="relative cursor-pointer">
                                                            <input
                                                                type="radio"
                                                                name="currency"
                                                                value={currency}
                                                                checked={form.currency === currency}
                                                                onChange={onChange}
                                                                className="sr-only"
                                                            />
                                                            <div className={`p-4 rounded-xl border-2 transition-all duration-200 hover:scale-102 ${form.currency === currency
                                                                ? 'border-green-500 bg-green-50 shadow-md'
                                                                : 'border-gray-200 bg-white hover:border-gray-300'
                                                                }`} style={{marginTop:"5px"}}>
                                                                <div className="flex items-center gap-5" >
                                                                    <span className="text-xl" >
                                                                        {currency === 'ETH' && <img src="/eth-icon.png" className="w-6 h-6"/>}
                                                                        {currency === 'USDC' && <img src="/usdc-icon.png" className="w-6 h-6"/>}
                                                                        {currency === 'USDT' && <img src="/usdt-icon.png" className="w-6 h-6"/>}
                                                                        {currency === 'MATIC' && '🟣'}
                                                                    </span>
                                                                    <span className="font-semibold text-gray-900">{currency}</span>
                                                                </div>
                                                            </div>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Service Details Card */}
                                <div className="relative group">
                                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                                    <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl">
                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-bold text-gray-900 mb-1" style={{color:"#333"}}>Service Details</h2>
                                                <p className="text-sm text-gray-600" style={{color:"#666"}}>What are you invoicing for?</p>
                                            </div>
                                        </div>

                                        {/* Service Type Grid */}
                                        <div className="mb-6">
                                            <label className="block text-sm font-semibold text-gray-900 mb-4">Service Type</label>
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                                {SERVICE_TYPES.map((serviceType) => (
                                                    <label key={serviceType} className="relative cursor-pointer">
                                                        <input
                                                            type="radio"
                                                            name="serviceType"
                                                            value={serviceType}
                                                            checked={form.serviceType === serviceType}
                                                            onChange={onChange}
                                                            className="sr-only"
                                                        />
                                                        <div className={`p-4 rounded-2xl border-2 transition-all duration-200 hover:scale-105 ${form.serviceType === serviceType
                                                            ? 'border-purple-500 bg-purple-50 shadow-lg'
                                                            : 'border-gray-200 bg-white hover:border-gray-300'
                                                            }`}>
                                                            <div className="text-center">
                                                                <span className="text-xl mb-2 block">
                                                                    {serviceType === 'Sponsorship' && '🤝'}
                                                                    {serviceType === 'Advertising' && '📢'}
                                                                    {serviceType === 'Affiliate Commission' && '💼'}
                                                                    {serviceType === 'Subscription' && '🔄'}
                                                                    {serviceType === 'Donations & Tips' && '🎁'}
                                                                    {serviceType === 'Other' && '📋'}
                                                                </span>
                                                                <div className="text-xs font-semibold text-gray-900">{serviceType}</div>
                                                            </div>
                                                        </div>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Description */}
                                        <div className="mb-6">
                                            <label className="block text-sm font-semibold text-gray-900 mb-3">Service Description</label>
                                            <div className="relative">
                                                <textarea
                                                    name="description"
                                                    rows={4}
                                                    style={{color:"#333"}}
                                                    placeholder="Describe your service in detail... e.g., Social media content creation, brand collaboration, consulting services, sponsored posts, etc."
                                                    value={form.description}
                                                    onChange={onChange}
                                                    required
                                                    className="w-full p-4 rounded-2xl border-2 border-gray-200 focus:border-purple-500 focus:ring-0 bg-white/50 backdrop-blur-sm resize-none transition-all duration-200"
                                                />
                                                <div className="absolute bottom-3 right-3 text-xs text-gray-400">
                                                    {form.description.length}/500
                                                </div>
                                            </div>
                                        </div>

                                        {/* Due Date */}
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-900 mb-3">Due Date (Optional)</label>
                                            <input
                                                type="date"
                                                style={{color:"#666"}}
                                                name="dueDate"
                                                min={new Date().toISOString().split("T")[0]}
                                                value={form.dueDate}
                                                onChange={onChange}
                                                className="p-4 rounded-2xl border-2 border-gray-200 focus:border-purple-500 focus:ring-0 bg-white/50 backdrop-blur-sm transition-all duration-200"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column - Live Preview & Submit */}
                            <div className="lg:col-span-1 space-y-8">

                                {/* Live Invoice Preview */}
                                <div className="sticky top-8">
                                    <div className="relative group">
                                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/15 to-blue-500/15 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                                        <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-xl">
                                            <div className="text-center mb-6">
                                                <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                </div>
                                                <h3 className="text-lg font-bold text-gray-900 mb-2" style={{color:"#333"}}>Invoice Preview</h3>
                                                <p className="text-sm text-gray-600" style={{color:"#666"}}>Live preview of your invoice</p>
                                            </div>

                                            {/* Preview Content */}
                                            <div className="space-y-4">
                                                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                                                    <div className="text-sm text-gray-600 mb-1">Amount</div>
                                                    <div className="text-2xl font-bold text-gray-900"style={{color:"#eee"}}>
                                                        {form.amount || '0.00'} {form.currency}
                                                    </div>
                                                </div>

                                                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                                                    <div className="text-sm text-gray-600 mb-1">Network</div>
                                                    <div className="font-semibold text-gray-900 capitalize" style={{color:"#eee"}}>
                                                        {form.network} Network
                                                    </div>
                                                </div>

                                                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                                                    <div className="text-sm text-gray-600 mb-1">Service</div>
                                                    <div className="font-semibold text-gray-900" style={{color:"#eee"}}>
                                                        {form.serviceType || 'Not selected'}
                                                    </div>
                                                </div>

                                                {form.description && (
                                                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                                                        <div className="text-sm text-gray-600 mb-1">Description</div>
                                                        <div className="text-sm text-gray-900 line-clamp-3" style={{color:"#eee"}}>
                                                            {form.description}
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                                                    <div className="text-sm text-gray-600 mb-1">Due Date</div>
                                                    <div className="font-semibold text-gray-900" style={{color:"#eee"}}>
                                                        {form.dueDate ? new Date(form.dueDate).toLocaleDateString() : '30 days from creation'}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Submit Button */}
                                            <div className="mt-8">
                                                <button
                                                    type="submit"
                                                    disabled={loading || !form.amount || !form.serviceType || !form.description}
                                                    className="w-full p-4 rounded-2xl bg-gradient-to-r from-green-500 to-green-600 text-white font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                                                >
                                                    {loading ? (
                                                        <>
                                                            <div className="spinner w-6 h-6"></div>
                                                            Creating...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                                            </svg>
                                                            Create Invoice
                                                        </>
                                                    )}
                                                </button>

                                                <div className="mt-4 p-3 rounded-xl bg-green-50 border border-green-200">
                                                    <div className="flex items-center gap-2">
                                                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        <span className="text-xs font-medium text-green-800">Secured by Request Network</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </main>
    );
}
