import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { handleError } from "@/utils/errorHandler";

type AuthType = "email" | "wallet";

const creatorTypes = [
    { value: "Instagram", label: "Instagram Influencer", icon: "📸" },
    { value: "TikTok", label: "TikTok Creator", icon: "🎵" },
    { value: "YouTube", label: "YouTube Creator", icon: "📹" },
    { value: "Twitch", label: "Twitch Streamer", icon: "🎮" },
    { value: "Twitter", label: "Twitter/X Influencer", icon: "🐦" },
    { value: "LinkedIn", label: "LinkedIn Creator", icon: "💼" },
    { value: "Other", label: "Other", icon: "✨" },
];

export default function Register() {
    const [authType, setAuthType] = useState<AuthType>("email");
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        email: "",
        password: "",
        creatorType: "Instagram",
    });

    const navigate = useNavigate();
    const { register, registerWithWallet } = useAuth();
    const { isConnected, address, connectWallet, disconnectWallet } = useWallet();

    const onChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => setForm((s) => ({ ...s, [e.target.name]: e.target.value }));

    const onEmailSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await register({ email: form.email, password: form.password }, false);
            if (res.success) navigate("/dashboard");
        } catch (err) {
            handleError(err);
        } finally {
            setLoading(false);
        }
    };

    const onWalletConnect = () => {
        try {
            connectWallet();
        } catch (err) {
            handleError(err);
        }
    };

    const onWalletRegister = async () => {
        if (!isConnected) {
            onWalletConnect();
            return;
        }
        setLoading(true);
        try {
            const res = await registerWithWallet(form.creatorType);
            if (res.success) navigate("/dashboard");
        } catch (err) {
            handleError(err);
        } finally {
            setLoading(false);
        }
    };

    const formatAddress = (addr: string) => {
        return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
    };

    const selectedCreator = creatorTypes.find(type => type.value === form.creatorType);

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-green-50 flex items-center justify-center p-4">
            {/* Background decorative elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', animation: 'pulseRequest 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(0, 212, 170, 0.05)' }}></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-3xl" style={{ background: 'linear-gradient(to right, rgba(0, 212, 170, 0.05), transparent)' }}></div>
            </div>

            <div className="relative w-full max-w-md">
                {/* Main Card */}
                <div className="card-glass p-8 animate-fade-in">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 animate-scale-in" style={{ background: 'linear-gradient(135deg, #00D4AA 0%, #00BF9A 100%)', filter: 'drop-shadow(0 0 20px rgba(0, 212, 170, 0.3))' }}>
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                            </svg>
                        </div>
                        <h1 className="heading-2 mb-2">Join FreelanceChain</h1>
                        <p className="text-small text-gray-500">Start getting paid in crypto today</p>
                    </div>

                    {/* Creator Type Selector */}
                    <div className="mb-8">
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                            What type of creator are you?
                        </label>
                        <div className="relative">
                            <select
                                name="creatorType"
                                value={form.creatorType}
                                onChange={onChange}
                                className="input appearance-none pr-10 cursor-pointer"
                            >
                                {creatorTypes.map((type) => (
                                    <option key={type.value} value={type.value}>
                                        {type.label}
                                    </option>
                                ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                                <span className="text-lg mr-2">{selectedCreator?.icon}</span>
                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Auth Type Selector */}
                    <div className="flex bg-gray-100 rounded-xl p-1 mb-8">
                        <button
                            type="button"
                            onClick={() => setAuthType("email")}
                            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${authType === "email"
                                ? "bg-white text-gray-900 shadow-soft"
                                : "text-gray-600 hover:text-gray-900"
                                }`}
                        >
                            <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                            </svg>
                            Email
                        </button>
                        <button
                            type="button"
                            onClick={() => setAuthType("wallet")}
                            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${authType === "wallet"
                                ? "bg-white text-gray-900 shadow-soft"
                                : "text-gray-600 hover:text-gray-900"
                                }`}
                        >
                            <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            Wallet
                        </button>
                    </div>

                    {/* Email Registration Form */}
                    {authType === "email" && (
                        <form onSubmit={onEmailSubmit} className="space-y-6 animate-fade-in">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Email address
                                </label>
                                <input
                                    name="email"
                                    type="email"
                                    value={form.email}
                                    onChange={onChange}
                                    className="input"
                                    placeholder="Enter your email"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Password
                                </label>
                                <input
                                    name="password"
                                    type="password"
                                    value={form.password}
                                    onChange={onChange}
                                    className="input"
                                    placeholder="Create a strong password"
                                    required
                                    minLength={6}
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Must be at least 6 characters long
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn btn-primary w-full py-3 text-base font-semibold"
                            >
                                {loading ? (
                                    <div className="flex items-center justify-center">
                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                        Creating account...
                                    </div>
                                ) : (
                                    <>
                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                        </svg>
                                        Create Account
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    {/* Wallet Registration */}
                    {authType === "wallet" && (
                        <div className="space-y-6 animate-fade-in">
                            {/* Connection Status */}
                            <div className="bg-gray-50 rounded-xl p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <div className={`w-3 h-3 rounded-full mr-3 ${isConnected ? 'bg-success-500' : 'bg-gray-300'}`}></div>
                                        <span className="text-sm font-medium text-gray-700">
                                            {isConnected ? 'Wallet Connected' : 'No wallet connected'}
                                        </span>
                                    </div>
                                    {isConnected && (
                                        <span className="text-xs text-gray-500 font-mono">
                                            {formatAddress(address || "")}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Wallet Actions */}
                            <div className="space-y-3">
                                {!isConnected ? (
                                    <button
                                        type="button"
                                        onClick={onWalletConnect}
                                        className="btn btn-secondary w-full py-3 text-base font-semibold"
                                    >
                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                        Connect Wallet
                                    </button>
                                ) : (
                                    <div className="space-y-3">
                                        <button
                                            type="button"
                                            onClick={onWalletRegister}
                                            disabled={loading}
                                            className="btn btn-primary w-full py-3 text-base font-semibold"
                                        >
                                            {loading ? (
                                                <div className="flex items-center justify-center">
                                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                                    Creating account...
                                                </div>
                                            ) : (
                                                <>
                                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                    </svg>
                                                    Register with Wallet
                                                </>
                                            )}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={disconnectWallet}
                                            className="btn btn-ghost w-full py-2 text-sm"
                                        >
                                            Disconnect Wallet
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Web3 Benefits */}
                            <div className="rounded-xl p-4 border" style={{ backgroundColor: 'rgba(0, 212, 170, 0.05)', borderColor: 'rgba(0, 212, 170, 0.2)' }}>
                                <div className="flex items-start">
                                    <div className="flex-shrink-0">
                                        <svg className="w-5 h-5 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: '#00D4AA' }}>
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                    </div>
                                    <div className="ml-3">
                                        <p className="text-sm font-medium" style={{ color: '#00A085' }}>
                                            Web3 Native Experience
                                        </p>
                                        <p className="text-xs mt-1" style={{ color: '#00BF9A' }}>
                                            Own your identity, control your funds, no intermediaries
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Footer */}
                    <div className="mt-8 pt-6 border-t border-gray-200 text-center">
                        <p className="text-sm text-gray-600">
                            Already have an account?{" "}
                            <Link
                                to="/login"
                                className="font-medium transition-colors hover:opacity-80"
                                style={{ color: '#00D4AA' }}
                            >
                                Sign in here
                            </Link>
                        </p>
                    </div>
                </div>

                {/* Brand Footer */}
                <div className="text-center mt-6">
                    <p className="text-xs text-gray-400">
                        Powered by Request Network
                    </p>
                </div>
            </div>
        </div>
    );
}
