import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
} from "react";
import type { PropsWithChildren } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { BrowserProvider } from "ethers";
import { SiweMessage } from "siwe"

// ---- Types ----
type AuthType = "email" | "wallet" | "hybrid";

export interface User {
    id?: string;
    email?: string;
    authType?: AuthType;
    walletAddress?: string;
    connectedWallets: [{
        wallet_address: string;
    }]
}

type EmailLogin = { email: string; password: string };
type WalletLogin = { walletAddress: string; signature: string; message: string };

type EmailRegister = {
    email: string;
    password: string;
    // isim vb.
};
type WalletRegister = WalletLogin & {
    creatorType?: string | null;
};

type AuthResponse = {
    token: string;
    user: User;
    refreshToken?: string;
};

type Result =
    | { success: true }
    | { success: false; error: string };

type GenerateMessageResult =
    | { success: true; message: string }
    | { success: false; error: string };

export interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (credentials: EmailLogin | WalletLogin, isWallet?: boolean) => Promise<Result>;
    loginWithWallet: () => Promise<Result>;
    register: (userData: EmailRegister | WalletRegister, isWallet?: boolean) => Promise<Result>;
    registerWithWallet: (creatorType?: string | null) => Promise<Result>;
    linkWalletToAccount: () => Promise<{ success: true }>;
    generateSiweMessage: (walletAddress: string) => Promise<GenerateMessageResult>;
    logout: () => void;
    isAuthenticated: boolean;
    isEmailUser: boolean;
    isWalletUser: boolean;
    isHybridUser: boolean;
}

// ---- EIP-1193 window.ethereum ----
declare global {
    interface Window {
        ethereum?: any; // dilersen Ethers Eip1193Provider tipini kullanabilirsin
    }
}

// ---- Context ----
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
    return ctx;
};

const API_BASE_URL = "http://localhost:3000";

const AuthProvider: React.FC<PropsWithChildren> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [token, setToken] = useState<string | null>(
        typeof window !== "undefined" ? localStorage.getItem("token") : null
    );


    // axios Authorization header
    useEffect(() => {
        if (token) {
            axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        } else {
            delete axios.defaults.headers.common["Authorization"];
        }
    }, [token]);

    const logout = useCallback(() => {
        setToken(null);
        setUser(null);
        if (typeof window !== "undefined") {
            localStorage.removeItem("token");
            localStorage.removeItem("refreshToken");
        }
        delete axios.defaults.headers.common["Authorization"];
        toast.success("Logged out successfully");
    }, []);

    // app start: /auth/me
    useEffect(() => {
        const checkAuth = async () => {
            if (token) {
                try {
                    const res = await axios.get<{ user: User }>(`${API_BASE_URL}/auth/me`);
                    setUser(res.data.user);
                } catch (err) {
                    console.error("Auth check failed:", err);
                    logout();
                }
            }
            setLoading(false);
        };
        void checkAuth();
    }, [token, logout]);

    const login = useCallback(
        async (credentials: EmailLogin | WalletLogin, isWallet = false): Promise<Result> => {
            try {
                const endpoint = isWallet ? "/auth/wallet-login" : "/auth/login";
                const { data } = await axios.post<AuthResponse>(`${API_BASE_URL}${endpoint}`, credentials);

                setToken(data.token);
                setUser(data.user);
                if (typeof window !== "undefined") {
                    localStorage.setItem("token", data.token);
                    if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);
                }
                axios.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;

                const name = data.user.email?.split("@")[0];
                toast.success(`Welcome back${name ? `, ${name}` : ""}!`);
                return { success: true };
            } catch (error: any) {
                const message = error?.response?.data?.error || "Login failed";
                toast.error(message);
                return { success: false, error: message };
            }
        },
        []
    );

    const getSiweForCurrentWallet = useCallback(async () => {
        if (!window.ethereum) throw new Error("Wallet bulunamadı");
        const provider = new BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        const { chainId } = await provider.getNetwork(); // bigint

        const nonce = (crypto?.randomUUID?.() || String(Math.random())).replace(/-/g, "");

        const msg = new SiweMessage({
            domain: "localhost:3000",
            address,
            statement: "Register my account with this wallet.",
            uri: "http://localhost:3000",
            version: "1",
            chainId: Number(chainId),
            nonce,
        });
        const message = msg.prepareMessage();
        const signature = await signer.signMessage(message);

        return { address, message, signature };
    }, []);

    const loginWithWallet = useCallback(async (): Promise<Result> => {
        const { address, message, signature } = await getSiweForCurrentWallet();
        return login(
            {
                walletAddress: address,
                signature,
                message,
            },
            true
        );
    }, [getSiweForCurrentWallet, login]);

    const register = useCallback(
        async (
            userData: EmailRegister | WalletRegister,
            isWallet = false
        ): Promise<Result> => {
            try {
                const endpoint = isWallet ? "/auth/register-wallet" : "/auth/register";
                const { data } = await axios.post<AuthResponse>(`${API_BASE_URL}${endpoint}`, userData);

                setToken(data.token);
                setUser(data.user);
                if (typeof window !== "undefined") {
                    localStorage.setItem("token", data.token);
                    if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);
                }
                axios.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;

                toast.success("Account created successfully!");
                return { success: true };
            } catch (error: any) {
                const message = error?.response?.data?.error || "Registration failed";
                toast.error(message);
                return { success: false, error: message };
            }
        },
        []
    );

    const registerWithWallet = useCallback(
        async (creatorType?: string | null): Promise<Result> => {
            const { address, message, signature } = await getSiweForCurrentWallet();
            return register(
                {
                    walletAddress: address,
                    signature,
                    message,
                    creatorType: creatorType ?? null,
                },
                true
            );
        },
        [getSiweForCurrentWallet, register]
    );

    const linkWalletToAccount = useCallback(async (): Promise<{ success: true }> => {
        // 1) Provider & signer
        const provider = new BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();

        // 2) chainId
        const hex: string = await window.ethereum.request({ method: "eth_chainId" });
        const chainId = parseInt(hex, 16);

        // 3) nonce
        const nonce = (crypto?.randomUUID?.() || String(Math.random())).replace(/-/g, "");

        // 4) SIWE message
        const msg = new SiweMessage({
            domain: "localhost:3000",
            address,
            statement: "Connect this wallet to my existing account.",
            uri: "http://localhost:3000",
            version: "1",
            chainId,
            nonce,
        });
        const prepared = msg.prepareMessage();
        const signature = await signer.signMessage(prepared);

        // 5) Backend
        await axios.post(`${API_BASE_URL}/auth/connect-wallet`, {
            walletAddress: address,
            signature,
            message: prepared,
            chainId,
        });

        // 6) Refresh user
        const me = await axios.get<{ user: User }>(`${API_BASE_URL}/auth/me`);
        setUser(me.data.user);

        toast.success("Wallet connected successfully!");
        return { success: true };
    }, []);

    const generateSiweMessage = useCallback(
        async (walletAddress: string): Promise<GenerateMessageResult> => {
            try {
                const { data } = await axios.post<{ message: string }>(
                    `${API_BASE_URL}/auth/siwe-message`,
                    { walletAddress }
                );
                return { success: true, message: data.message };
            } catch (error: any) {
                const message = error?.response?.data?.error || "Failed to generate message";
                toast.error(message);
                return { success: false, error: message };
            }
        },
        []
    );

    const value: AuthContextType = {
        user,
        loading,
        login,
        loginWithWallet,
        register,
        logout,
        registerWithWallet,
        generateSiweMessage,
        linkWalletToAccount,
        isAuthenticated: !!user,
        isEmailUser: user?.authType === "email",
        isWalletUser: user?.authType === "wallet",
        isHybridUser: user?.authType === "hybrid",
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
