import {
    createContext, useContext, useMemo, useCallback, useState,
} from "react";
import type { ReactNode } from "react";
import { useAccount, useConnect, useDisconnect, useSwitchChain, useChainId, useSignMessage } from "wagmi";
import { getProviderName } from "../lib/wallet/detectProvider";
import axios from "axios";
import { BrowserProvider } from "ethers";
import { useConnectModal } from "@rainbow-me/rainbowkit";

type WalletMode = "dashboard" | "checkout";

export interface WalletContextType {
    mode: WalletMode;
    address?: `0x${string}`;
    isConnected: boolean;
    chainId?: number;
    providerName?: string;

    // actions
    connectWallet: () => void;  // genelde <ConnectButton/> önerilir; bu fallback
    disconnectWallet: () => void;
    switchNetwork: (targetId: number) => Promise<void>;
    ensureNetwork: (targetId: number) => Promise<void>;

    // dashboard-only:
    siweSignIn?: () => Promise<void>;

    // legacy:
    sendTransaction: (tx: {
        to: `0x${string}`;
        value?: string; // hex veya wei string
        data?: `0x${string}`;
        gas?: string;
        gasPrice?: string;
    }) => Promise<string>;
    watchAsset: (args: { address: `0x${string}`; symbol: string; decimals?: number; image?: string }) => Promise<boolean>;
    makePaymentBaseMainnet: (args: { instructions: { transactions: Array<{ to: `0x${string}`; data?: `0x${string}`; value?: any }> } }) => Promise<string | null>;
}

const Ctx = createContext<WalletContextType | undefined>(undefined);
export const useWallet = () => {
    const c = useContext(Ctx);
    if (!c) throw new Error("useWallet must be used within WalletProvider");
    return c;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export function WalletProvider({
    children,
    mode,
}: {
    children: ReactNode;
    mode: WalletMode;
}) {
    const { address, isConnected } = useAccount();
    const chainId = useChainId();
    const { openConnectModal } = useConnectModal();
    const { connect, connectors } = useConnect();
    const { disconnect } = useDisconnect();
    const { switchChainAsync } = useSwitchChain();
    const { signMessageAsync } = useSignMessage();
    const [providerName] = useState<string | undefined>(() => getProviderName());

    // ---- actions ----
    const connectWallet = useCallback(() => {
        if (openConnectModal) {
            // RainbowKit modalını aç
            openConnectModal();
            return;
        }
        // Fallback: modal yoksa ilk connector ile deneyelim
        if (connectors?.[0]) connect({ connector: connectors[0] });
    }, [openConnectModal, connectors, connect]);


    const disconnectWallet = useCallback(() => {
        disconnect();
    }, [disconnect]);

    const switchNetwork = useCallback(async (targetId: number) => {
        if (!chainId || chainId !== targetId) {
            await switchChainAsync({ chainId: targetId });
        }
    }, [chainId, switchChainAsync]);

    const ensureNetwork = switchNetwork;

    // ---- SIWE (sadece dashboard) ----
    const siweSignIn = useCallback(async () => {
        if (mode !== "dashboard") return;
        if (!address) throw new Error("Wallet not connected");
        if (!chainId) throw new Error("Chain ID not available");

        // Import buildSiweMessage from utils
        const { buildSiweMessage } = await import('../utils/siweClient');

        // Build message client-side with proper domain
        const message = await buildSiweMessage(address, chainId, 'Sign in with Ethereum to Paycrypt');
        const signature = await signMessageAsync({ message });

        await axios.post(`${API_BASE_URL}/auth/wallet-login`, {
            walletAddress: address,
            signature,
            message,
        });
        // Token ve user set işlemlerini AuthContext'te yönetiyorsan burada sadece endpoint'e vurmak yeterli.
    }, [mode, address, chainId, signMessageAsync]);

    // ---- legacy sendTransaction (window.ethereum üzerinden) ----
    const sendTransaction = useCallback(async (tx: {
        to: `0x${string}`;
        value?: string;
        data?: `0x${string}`;
        gas?: string;
        gasPrice?: string;
    }) => {
        const eth: any = (globalThis as any).ethereum;
        if (!eth) throw new Error("Cüzdan yok.");
        // isConnected değilse kullanıcıya UI üzerinden bağlat (ConnectButton).
        const hash: string = await eth.request({
            method: "eth_sendTransaction",
            params: [tx],
        });
        return hash;
    }, []);

    const watchAsset = useCallback(async (args: {
        address: `0x${string}`;
        symbol: string;
        decimals?: number;
        image?: string;
    }) => {
        const eth: any = (globalThis as any).ethereum;
        if (!eth) throw new Error("Cüzdan yok.");
        return eth.request({
            method: "wallet_watchAsset",
            params: {
                type: "ERC20",
                options: {
                    address: args.address,
                    symbol: args.symbol,
                    decimals: args.decimals ?? 18,
                    image: args.image,
                },
            },
        });
    }, []);

    // ---- makePaymentBaseMainnet (aynen korundu) ----
    async function makePaymentBaseMainnet({ instructions }: {
        instructions: { transactions: Array<{ to: `0x${string}`; data?: `0x${string}`; value?: any }> }
    }): Promise<string | null> {
        if (!globalThis.window?.ethereum) throw new Error("Wallet bulunamadı");
        const txs = instructions?.transactions;
        if (!Array.isArray(txs) || txs.length === 0) throw new Error("Payment instructions boş");

        const provider = new BrowserProvider(globalThis.window.ethereum);

        // Base mainnet (8453)
        const cur = await provider.send("eth_chainId", []);
        const baseHex = "0x2105";
        if (String(cur).toLowerCase() !== baseHex) {
            await globalThis.window.ethereum.request({
                method: "wallet_switchEthereumChain",
                params: [{ chainId: baseHex }],
            });
        }

        const signer = await provider.getSigner();
        let lastHash: string | null = null;

        for (const t of txs) {
            const tx = {
                to: t.to,
                data: t.data ?? "0x",
                value: (t as any).value?.hex ?? (t as any).value ?? "0x0",
            } as any;

            try {
                tx.gasLimit = await provider.estimateGas({ ...tx, from: await signer.getAddress() });
            } catch { /* metamask kendi hesaplar */ }

            const resp = await signer.sendTransaction(tx);
            await resp.wait(1);
            lastHash = resp.hash;
        }

        return lastHash;
    }

    const value: WalletContextType = useMemo(
        () => ({
            mode,
            address,
            isConnected,
            chainId,
            providerName,
            connectWallet,
            disconnectWallet,
            switchNetwork,
            ensureNetwork,
            siweSignIn: mode === "dashboard" ? siweSignIn : undefined,
            sendTransaction,
            watchAsset,
            makePaymentBaseMainnet,
        }),
        [
            mode, address, isConnected, chainId, providerName,
            connectWallet, disconnectWallet, switchNetwork, ensureNetwork,
            siweSignIn, sendTransaction
        ]
    );

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
