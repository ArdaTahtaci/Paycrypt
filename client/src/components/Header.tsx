import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function Header() {
    const { user, isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate("/");
        setIsMobileMenuOpen(false);
    };

    const displayName =
        user?.email ??
        (user?.walletAddress ? `${user.walletAddress.slice(0, 6)}…${user.walletAddress.slice(-4)}` : "");

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen);
    };

    return (
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200/50 transition-all duration-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <div className="flex-shrink-0">
                        <Link
                            to="/"
                            className="flex items-center space-x-2 group transition-all duration-200 hover:scale-105"
                        >
                            <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200"
                                style={{
                                    background: 'linear-gradient(135deg, #00D4AA 0%, #00BF9A 100%)',
                                    boxShadow: '0 4px 14px 0 rgba(0, 212, 170, 0.15)'
                                }}
                            >
                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            </div>
                            <span className="text-xl font-bold text-gray-900 group-hover:text-gray-700 transition-colors">
                                Paycrypt
                            </span>
                        </Link>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center space-x-8" aria-label="Primary">
                        {isAuthenticated ? (
                            <>
                                <div className="flex items-center space-x-6">
                                    <NavLink
                                        to="/dashboard"
                                        end
                                        className={({ isActive }) =>
                                            `text-sm font-medium transition-all duration-200 hover:scale-105 ${isActive
                                                ? 'text-gray-900 border-b-2 pb-1'
                                                : 'text-gray-800 hover:text-gray-900'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            borderBottomColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Dashboard
                                    </NavLink>
                                    <NavLink
                                        to="/invoices"
                                        end
                                        className={({ isActive }) =>
                                            `text-sm font-medium transition-all duration-200 hover:scale-105 ${isActive
                                                ? 'text-gray-900 border-b-2 pb-1'
                                                : 'text-gray-800 hover:text-gray-900'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            borderBottomColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Invoices
                                    </NavLink>
                                    <NavLink
                                        to="/wallet"
                                        end
                                        className={({ isActive }) =>
                                            `text-sm font-medium transition-all duration-200 hover:scale-105 ${isActive
                                                ? 'text-gray-900 border-b-2 pb-1'
                                                : 'text-gray-800 hover:text-gray-900'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            borderBottomColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Wallet
                                    </NavLink>
                                    <NavLink
                                        to="/profile"
                                        end
                                        className={({ isActive }) =>
                                            `text-sm font-medium transition-all duration-200 hover:scale-105 ${isActive
                                                ? 'text-gray-900 border-b-2 pb-1'
                                                : 'text-gray-800 hover:text-gray-900'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            borderBottomColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Profile
                                    </NavLink>
                                </div>

                                {/* User Menu */}
                                <div className="flex items-center space-x-4 pl-6 border-l border-gray-200">
                                    <div className="flex items-center space-x-3">
                                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                                            <svg className="w-4 h-4 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                        </div>
                                        <span className="text-sm font-semibold text-gray-800 max-w-32 truncate">
                                            {displayName}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="text-sm text-gray-500 hover:text-gray-700 transition-colors duration-200"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                        </svg>
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center space-x-4">
                                <NavLink
                                    to="/login"
                                    end
                                    className="text-sm font-medium text-gray-800 hover:text-gray-900 transition-colors duration-200"
                                >
                                    Login
                                </NavLink>
                                <NavLink
                                    to="/register"
                                    end
                                    className="btn btn-primary px-4 py-2 text-sm"
                                >
                                    Get Started
                                </NavLink>
                            </div>
                        )}
                    </nav>

                    {/* Mobile menu button */}
                    <div className="md:hidden">
                        <button
                            type="button"
                            onClick={toggleMobileMenu}
                            className="text-gray-800 hover:text-gray-900 focus:outline-none focus:text-gray-900 transition-colors duration-200"
                            aria-expanded="false"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {isMobileMenuOpen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation */}
                {isMobileMenuOpen && (
                    <div className="md:hidden animate-fade-in">
                        <div className="px-2 pt-2 pb-3 space-y-1 bg-white/95 backdrop-blur-md rounded-lg mt-2 border border-gray-200/50 shadow-lg">
                            {isAuthenticated ? (
                                <>
                                    <div className="px-3 py-2 border-b border-gray-200 mb-2">
                                        <div className="flex items-center space-x-3">
                                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                                                <svg className="w-4 h-4 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                            </div>
                                            <span className="text-sm font-semibold text-gray-800">
                                                {displayName}
                                            </span>
                                        </div>
                                    </div>
                                    <NavLink
                                        to="/dashboard"
                                        end
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={({ isActive }) =>
                                            `block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${isActive
                                                ? 'text-white'
                                                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            backgroundColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Dashboard
                                    </NavLink>
                                    <NavLink
                                        to="/invoices"
                                        end
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={({ isActive }) =>
                                            `block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${isActive
                                                ? 'text-white'
                                                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            backgroundColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Invoices
                                    </NavLink>
                                    <NavLink
                                        to="/wallet"
                                        end
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={({ isActive }) =>
                                            `block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${isActive
                                                ? 'text-white'
                                                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            backgroundColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Wallet
                                    </NavLink>
                                    <NavLink
                                        to="/profile"
                                        end
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={({ isActive }) =>
                                            `block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${isActive
                                                ? 'text-white'
                                                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                                            }`
                                        }
                                        style={({ isActive }) => ({
                                            backgroundColor: isActive ? '#00D4AA' : 'transparent'
                                        })}
                                    >
                                        Profile
                                    </NavLink>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-800 hover:text-red-700 hover:bg-red-50 transition-colors duration-200"
                                    >
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <>
                                    <NavLink
                                        to="/login"
                                        end
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 transition-colors duration-200"
                                    >
                                        Login
                                    </NavLink>
                                    <NavLink
                                        to="/register"
                                        end
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="block px-3 py-2 rounded-md text-base font-medium text-white transition-colors duration-200"
                                        style={{ backgroundColor: '#00D4AA' }}
                                    >
                                        Get Started
                                    </NavLink>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </header>
    );
}
