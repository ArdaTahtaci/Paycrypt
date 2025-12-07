// src/utils/errorHandler.ts
import toast from "react-hot-toast";
// (opsiyonel) Axios tip kontrolü için
import type { AxiosError } from "axios";

// ==== Types ====

export type AppErrorCode =
    | "WALLETCONNECT_INTERRUPTED"
    | "USER_REJECTED"
    | "WALLET_NOT_FOUND"
    | "CHAIN_NOT_ADDED"
    | "CHAIN_SWITCH_FAILED"
    | "RPC_NETWORK_ERROR"
    | "NETWORK_OFFLINE"
    | "AXIOS_4XX"
    | "AXIOS_5XX"
    | "AUTH_TOKEN_EXPIRED"
    | "SIWE_FAILED"
    | "UNKNOWN";

export type NormalizedError = {
    code: AppErrorCode;
    message: string;
    details?: unknown;
    retryable?: boolean;
    severity?: "info" | "warn" | "error";
};

// ==== Helpers ====

const DEBUG = !!import.meta.env.DEV || !!import.meta.env.VITE_DEBUG_ERRORS;

const isAxiosError = (e: any): e is AxiosError =>
    !!e && typeof e === "object" && ("isAxiosError" in e || "response" in e);

const msg = (e: any) =>
    e?.message ?? e?.data?.message ?? e?.response?.data?.message ?? String(e);

const codeOf = (e: any) =>
    e?.code ?? e?.error?.code ?? e?.response?.status ?? e?.statusCode;

const includes = (s: unknown, needle: string) =>
    typeof s === "string" && s.toLowerCase().includes(needle.toLowerCase());

const isWC = (e: any) =>
    includes(msg(e), "walletconnect") ||
    includes(msg(e), "connection interrupted") ||
    includes(msg(e), "websocket") ||
    includes(msg(e), "session") ||
    includes(e?.name, "WalletConnect");

const isUserRejected = (e: any) =>
    codeOf(e) === 4001 || includes(msg(e), "user rejected") || includes(msg(e), "rejected");

const isWalletNotFound = () =>
    typeof (globalThis as any).ethereum === "undefined";

const isChainNotAdded = (e: any) =>
    codeOf(e) === 4902 || includes(msg(e), "Unrecognized chain ID");

const isChainSwitchFailed = (e: any) =>
    includes(msg(e), "wallet_switchEthereumChain");

const isNetworkOffline = () => typeof navigator !== "undefined" && !navigator.onLine;

const isAuthExpired = (e: any) =>
    includes(msg(e), "jwt") || includes(msg(e), "token") || includes(msg(e), "expired");

const isSiweFailed = (e: any) =>
    includes(msg(e), "siwe") || includes(msg(e), "signature") || includes(msg(e), "nonce");

// ==== Normalizer ====

export function normalizeError(e: any): NormalizedError {
    try {
        if (isNetworkOffline()) {
            return {
                code: "NETWORK_OFFLINE",
                message: "You appear to be offline. Please check your connection.",
                retryable: true,
                severity: "warn",
                details: e,
            };
        }
        if (isWalletNotFound()) {
            return {
                code: "WALLET_NOT_FOUND",
                message: "No wallet detected. Please install or open a wallet.",
                retryable: false,
                severity: "error",
                details: e,
            };
        }
        if (isUserRejected(e)) {
            return {
                code: "USER_REJECTED",
                message: "Request was rejected.",
                retryable: true,
                severity: "info",
                details: e,
            };
        }
        if (isWC(e)) {
            return {
                code: "WALLETCONNECT_INTERRUPTED",
                message: "Wallet connection interrupted. Please reconnect.",
                retryable: true,
                severity: "warn",
                details: e,
            };
        }
        if (isChainNotAdded(e)) {
            return {
                code: "CHAIN_NOT_ADDED",
                message: "The requested network is not added to your wallet.",
                retryable: true,
                severity: "warn",
                details: e,
            };
        }
        if (isChainSwitchFailed(e)) {
            return {
                code: "CHAIN_SWITCH_FAILED",
                message: "Network switch failed. Try switching in your wallet.",
                retryable: true,
                severity: "warn",
                details: e,
            };
        }
        if (isSiweFailed(e)) {
            return {
                code: "SIWE_FAILED",
                message: "Signature verification failed. Please try again.",
                retryable: true,
                severity: "error",
                details: e,
            };
        }
        if (isAuthExpired(e)) {
            return {
                code: "AUTH_TOKEN_EXPIRED",
                message: "Your session expired. Please log in again.",
                retryable: true,
                severity: "warn",
                details: e,
            };
        }

        // Axios
        if (isAxiosError(e as ErrorEvent)) {
            const status = e.response?.status;
            if (status && status >= 500) {
                return {
                    code: "AXIOS_5XX",
                    message: e.response?.data?.error ?? "Server error. Please try again later.",
                    retryable: true,
                    severity: "error",
                    details: e,
                };
            }
            if (status && status >= 400) {
                return {
                    code: "AXIOS_4XX",
                    message: e.response?.data?.error ?? "Request error.",
                    retryable: false,
                    severity: "warn",
                    details: e,
                };
            }
            // Network / CORS / timeout vb.
            return {
                code: "RPC_NETWORK_ERROR",
                message: "Network error. Please check your connection and try again.",
                retryable: true,
                severity: "warn",
                details: e,
            };
        }

        // Varsayılan
        return {
            code: "UNKNOWN",
            message: msg(e) || "Unexpected error occurred.",
            retryable: false,
            severity: "error",
            details: e,
        };
    } catch {
        return { code: "UNKNOWN", message: "Unexpected error occurred.", severity: "error" };
    }
}

// ==== Toasting ====

const toastIds: Partial<Record<AppErrorCode, string>> = {
    WALLETCONNECT_INTERRUPTED: "walletconnect-interrupted",
    USER_REJECTED: "user-rejected",
    WALLET_NOT_FOUND: "wallet-not-found",
    CHAIN_NOT_ADDED: "chain-not-added",
    CHAIN_SWITCH_FAILED: "chain-switch-failed",
    RPC_NETWORK_ERROR: "rpc-network-error",
    NETWORK_OFFLINE: "network-offline",
    AXIOS_4XX: "axios-4xx",
    AXIOS_5XX: "axios-5xx",
    AUTH_TOKEN_EXPIRED: "auth-expired",
    SIWE_FAILED: "siwe-failed",
    UNKNOWN: "unknown",
};

export function showErrorToast(n: NormalizedError) {
    const id = toastIds[n.code] ?? "app-error";
    const text = n.message;

    if (n.severity === "info") return toast.success(text, { id, duration: 2500 });
    if (n.severity === "warn") return toast(text, { id, duration: 3500 });
    return toast.error(text, { id, duration: 4000 });
}

// Tek yerden kullanmak için:
export function handleError(e: any): NormalizedError {
    const n = normalizeError(e);
    showErrorToast(n);
    if (DEBUG) console.error("[HandledError]", n.code, n.message, n.details ?? e);
    return n;
}

// Promise helper: try/catch sarar, toast gösterir, hatayı yeniden fırlatır
export async function withErrorToast<T>(p: Promise<T>): Promise<T> {
    try {
        return await p;
    } catch (e: any) {
        handleError(e);
        throw e;
    }
}

// ==== Global listeners ====

export function setupGlobalErrorHandler() {
    const onRejection = (event: PromiseRejectionEvent) => {
        const n = normalizeError(event.reason);

        // WalletConnect / network / user rejected gibi bilinen vakalarda konsola düşürmeyelim
        if (
            ["WALLETCONNECT_INTERRUPTED", "NETWORK_OFFLINE", "USER_REJECTED"].includes(n.code)
        ) {
            event.preventDefault();
        }
        showErrorToast(n);
        if (DEBUG) console.error("[unhandledrejection]", n, event.reason);
    };

    const onError = (event: ErrorEvent) => {
        const e = event as ErrorEvent;
        const n = normalizeError(e.error ?? event.message);

        if (
            ["WALLETCONNECT_INTERRUPTED", "NETWORK_OFFLINE"].includes(n.code)
        ) {
            event.preventDefault();
        }
        showErrorToast(n);
        if (DEBUG) console.error("[error]", n, event.error);
    };

    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("error", onError);

    // cleanup
    return () => {
        window.removeEventListener("unhandledrejection", onRejection);
        window.removeEventListener("error", onError);
    };
}
