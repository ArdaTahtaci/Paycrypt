import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { handleError } from "@/utils/errorHandler";

type AuthType = "email" | "wallet";

export default function Login() {
    const [authType, setAuthType] = useState<AuthType>("email");
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({ email: "", password: "" });

    const navigate = useNavigate();
    const { login, loginWithWallet } = useAuth();
    const { isConnected, address, connectWallet, disconnectWallet } = useWallet();

    const onChange = (e: React.ChangeEvent<HTMLInputElement>) =>
        setForm((s) => ({ ...s, [e.target.name]: e.target.value }));

    const onEmailSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await login({ email: form.email, password: form.password }, false);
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

    const onWalletLogin = async () => {
        if (!isConnected) {
            onWalletConnect();
            return;
        }
        setLoading(true);
        try {
            const res = await loginWithWallet();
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

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-green-50 flex items-center justify-center p-4">
            {/* Background decorative elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)', animation: 'pulseRequest 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(0, 212, 170, 0.05)' }}></div>
            </div>

            <div className="relative w-full max-w-md">
                {/* Main Card */}
                <div className="card-glass p-8 animate-fade-in">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 animate-scale-in" style={{ backgroundColor: '#00D4AA' }}>
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                        </div>
                        <h1 className="heading-2 mb-2">Welcome back</h1>
                        <p className="text-small text-gray-500">Sign in to your FreelanceChain account</p>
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

                    {/* Email Login Form */}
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
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn btn-primary w-full py-3 text-base font-semibold"
                            >
                                {loading ? (
                                    <div className="flex items-center justify-center">
                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                        Signing in...
                                    </div>
                                ) : (
                                    "Sign In"
                                )}
                            </button>
                        </form>
                    )}

                    {/* Wallet Login */}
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
                                            onClick={onWalletLogin}
                                            disabled={loading}
                                            className="btn btn-primary w-full py-3 text-base font-semibold"
                                        >
                                            {loading ? (
                                                <div className="flex items-center justify-center">
                                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                                    Signing message...
                                                </div>
                                            ) : (
                                                <>
                                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m0 0a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9a2 2 0 012-2m0 0V7a2 2 0 012-2h2a2 2 0 012 2v2M9 7a2 2 0 012-2h2a2 2 0 012 2v2" />
                                                    </svg>
                                                    Sign-In with Wallet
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
                        </div>
                    )}

                    {/* Footer */}
                    <div className="mt-8 pt-6 border-t border-gray-200 text-center">
                        <p className="text-sm text-gray-600">
                            Don't have an account?{" "}
                            <Link
                                to="/register"
                                className="font-medium transition-colors hover:opacity-80"
                                style={{ color: '#00D4AA' }}
                            >
                                Create one here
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
