import React, { lazy, Suspense } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Providers & Context
import AuthProvider, { useAuth } from "../context/AuthContext";
import { WalletProvider } from "../context/WalletContext";

// UI
import Header from "@/components/Header";

// Lazy pages
const Home = lazy(() => import("@/pages/Home"));
const Login = lazy(() => import("@/pages/Auth/Login"));
const Register = lazy(() => import("@/pages/Auth/Register"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Invoices = lazy(() => import("@/pages/Invoices"));
const CreateInvoice = lazy(() => import("@/pages/CreateInvoice"));
const SellerProfile = lazy(() => import("@/pages/SellerProfile"));
const Wallet = lazy(() => import("@/pages/Wallet"));
const PayPage = lazy(() => import("@/pages//PayPage"));
const NotFound = lazy(() => import("@/pages/NotFound")); // basit bir 404 sayfası ekle

const Loader = () => <div className="p-8 text-center">Loading…</div>;

/** Sadece dashboard modunda auth kontrolü */
function RequireAuth({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, loading } = useAuth();
    if (loading) return <Loader />;
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    return <>{children}</>;
}

/** Dış ödeme sayfaları – header yok, SIWE yok */
function CheckoutLayout() {
    return (
        <WalletProvider mode="checkout">
            <Toaster
                position="top-right"
                toastOptions={{ duration: 4000, style: { background: "#363636", color: "#fff" } }}
            />
            <Suspense fallback={<Loader />}>
                <Outlet />
            </Suspense>
        </WalletProvider>
    );
}

/** Ana uygulama – Header, Auth, SIWE destekli cüzdan */
function MainLayout() {
    return (
        <AuthProvider>
            <WalletProvider mode="dashboard">
                <Header />
                <Toaster
                    position="top-right"
                    toastOptions={{ duration: 4000, style: { background: "#363636", color: "#fff" } }}
                />
                <main className="main-content">
                    <Suspense fallback={<Loader />}>
                        <Outlet />
                    </Suspense>
                </main>
            </WalletProvider>
        </AuthProvider>
    );
}

export default function AppRouter() {
    return (
        <Routes>
            {/* External pay route */}
            <Route path="/pay/:requestId" element={<CheckoutLayout />}>
                <Route index element={<PayPage />} />
            </Route>

            {/* Main app */}
            <Route path="/" element={<MainLayout />}>
                <Route index element={<Home />} />
                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />

                <Route
                    path="dashboard"
                    element={
                        <RequireAuth>
                            <Dashboard />
                        </RequireAuth>
                    }
                />
                <Route
                    path="invoices"
                    element={
                        <RequireAuth>
                            <Invoices />
                        </RequireAuth>
                    }
                />
                <Route
                    path="invoices/create"
                    element={
                        <RequireAuth>
                            <CreateInvoice />
                        </RequireAuth>
                    }
                />
                <Route
                    path="profile"
                    element={
                        <RequireAuth>
                            <SellerProfile />
                        </RequireAuth>
                    }
                />
                <Route
                    path="wallet"
                    element={
                        <RequireAuth>
                            <Wallet />
                        </RequireAuth>
                    }
                />

                {/* 404 */}
                <Route path="*" element={<NotFound />} />
            </Route>

            {/* Pay dışı her şeyi yakalayan 404 */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
