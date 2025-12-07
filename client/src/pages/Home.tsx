import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
    const { isAuthenticated } = useAuth();

    return (
        <main className="min-h-screen">
            {/* Hero Section */}
            <section
                aria-labelledby="home-hero-title"
                className="relative overflow-hidden bg-gradient-to-br from-gray-50 via-white to-green-50 py-20 lg:py-32"
            >
                {/* Background decorative elements */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(0, 212, 170, 0.08)' }}></div>
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(0, 212, 170, 0.05)' }}></div>
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-3xl" style={{ background: 'linear-gradient(to right, rgba(0, 212, 170, 0.03), transparent)' }}></div>
                </div>

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    {/* Main Hero Content */}
                    <div className="max-w-4xl mx-auto mb-16">
                        <h1
                            id="home-hero-title"
                            className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight"
                        >
                            Get Paid Like a
                            <span className="block" style={{ color: '#00D4AA' }}>Pro Creator</span>
                        </h1>

                        <p className="text-xl md:text-2xl text-gray-600 mb-8 leading-relaxed max-w-3xl mx-auto">
                            The first platform that bridges traditional social media creators to
                            <span className="font-semibold" style={{ color: '#00D4AA' }}> Web3 payments</span>.
                            <br />
                            Create professional invoices, accept crypto, and track your income seamlessly.
                        </p>

                        {/* Primary actions */}
                        <nav aria-label="Primary actions" className="flex flex-col sm:flex-row items-center justify-center gap-4">
                            {isAuthenticated ? (
                                <Link
                                    to="/dashboard"
                                    className="btn btn-primary px-8 py-4 text-lg font-semibold shadow-request hover:shadow-request-lg transition-all duration-200"
                                >
                                    Go to Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        to="/register"
                                        className="btn btn-primary px-8 py-4 text-lg font-semibold shadow-request hover:shadow-request-lg transition-all duration-200"
                                    >
                                        Get Started Free
                                    </Link>
                                    <Link
                                        to="/login"
                                        className="btn btn-secondary px-8 py-4 text-lg font-semibold transition-all duration-200"
                                    >
                                        Sign In
                                    </Link>
                                </>
                            )}
                        </nav>
                    </div>

                    {/* Audience selector cards */}
                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        <article className="card card-hover p-8 text-center transition-all duration-300 hover:-translate-y-2">
                            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)' }}>
                                <svg className="w-8 h-8" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 11-8 0 4 4 0 018 0zM16 8v4m0 0v4m0-4h4m-4 0h-4" />
                                </svg>
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-4">Traditional Creators</h3>
                            <p className="text-gray-600 leading-relaxed">
                                Instagram, TikTok, YouTube creators. Start with familiar email/password,
                                upgrade to crypto when you're ready. No technical knowledge required.
                            </p>
                        </article>

                        <article className="card card-hover p-8 text-center transition-all duration-300 hover:-translate-y-2">
                            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)' }}>
                                <svg className="w-8 h-8" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-4">Web3 Natives</h3>
                            <p className="text-gray-600 leading-relaxed">
                                Connect your wallet directly. Full control, advanced features,
                                DeFi integration, and instant crypto payments.
                            </p>
                        </article>
                    </div>
                </div>
            </section>

            {/* Why FreelanceChain Section */}
            <section
                aria-labelledby="why-title"
                className="py-20 lg:py-32 bg-white"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2
                            id="why-title"
                            className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-6"
                        >
                            Why Choose
                            <span className="block" style={{ color: '#00D4AA' }}>FreelanceChain?</span>
                        </h2>
                        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                            Built for creators, by creators. Experience the future of payments today.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="text-center group">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)' }}>
                                <svg className="w-10 h-10" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                                </svg>
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-4">Easy Onboarding</h3>
                            <p className="text-gray-600 leading-relaxed">
                                Start with familiar email/password. No wallet needed initially.
                                Upgrade to crypto when you're ready to explore Web3.
                            </p>
                        </div>

                        <div className="text-center group">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)' }}>
                                <svg className="w-10 h-10" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-4">Crypto Payments</h3>
                            <p className="text-gray-600 leading-relaxed">
                                Accept payments in ETH, USDC, USDT and more. Lower fees,
                                faster transfers, and global accessibility.
                            </p>
                        </div>

                        <div className="text-center group">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110" style={{ backgroundColor: 'rgba(0, 212, 170, 0.1)' }}>
                                <svg className="w-10 h-10" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-4">Tax Ready</h3>
                            <p className="text-gray-600 leading-relaxed">
                                Automatic income tracking and tax-ready reports.
                                Export to QuickBooks, TurboTax, and other accounting software.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Social Proof Section */}
            <section className="py-20 lg:py-32 bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                        Trusted by Creators Worldwide
                    </h2>
                    <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto">
                        Join thousands of creators who've already transformed their payment experience
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center">
                        <div className="flex items-center justify-center">
                            <div className="text-2xl font-bold text-gray-400">10K+</div>
                        </div>
                        <div className="flex items-center justify-center">
                            <div className="text-2xl font-bold text-gray-400">$2M+</div>
                        </div>
                        <div className="flex items-center justify-center">
                            <div className="text-2xl font-bold text-gray-400">50+</div>
                        </div>
                        <div className="flex items-center justify-center">
                            <div className="text-2xl font-bold text-gray-400">24/7</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center mt-4">
                        <div className="text-sm text-gray-500">Active Creators</div>
                        <div className="text-sm text-gray-500">Total Payments</div>
                        <div className="text-sm text-gray-500">Countries</div>
                        <div className="text-sm text-gray-500">Support</div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-20 lg:py-32 bg-gradient-to-r from-gray-900 to-gray-800 text-white">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-3xl md:text-4xl font-bold mb-6">
                        Ready to Get Paid Like a Pro?
                    </h2>
                    <p className="text-xl text-gray-300 mb-8">
                        Join the creator economy revolution. Start accepting crypto payments today.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        {isAuthenticated ? (
                            <Link
                                to="/dashboard"
                                className="btn btn-primary px-8 py-4 text-lg font-semibold shadow-request hover:shadow-request-lg transition-all duration-200"
                            >
                                Go to Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/register"
                                    className="btn btn-primary px-8 py-4 text-lg font-semibold shadow-request hover:shadow-request-lg transition-all duration-200"
                                >
                                    Start Earning Today
                                </Link>
                                <Link
                                    to="/login"
                                    className="btn btn-secondary px-8 py-4 text-lg font-semibold transition-all duration-200"
                                >
                                    Sign In
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}
