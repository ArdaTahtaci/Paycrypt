// providers/AppProviders.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, createConfig } from "wagmi";
import { http } from "viem";
import { mainnet, base, polygon, optimism, arbitrum } from "viem/chains";
import { CivicAuthProvider } from "@civic/auth-web3/react";
import { embeddedWallet, useAutoConnect } from "@civic/auth-web3/wagmi";

const wagmiConfig = createConfig({
    chains: [mainnet, base, polygon, optimism, arbitrum],
    transports: {
        [mainnet.id]: http(),
        [base.id]: http(),
        [polygon.id]: http(),
        [optimism.id]: http(),
        [arbitrum.id]: http(),
    },
    connectors: [embeddedWallet()],
});

const qc = new QueryClient();

export function AppProviders({ children }: { children: React.ReactNode }) {
    return (
        <QueryClientProvider client={qc}>
            <WagmiProvider config={wagmiConfig}>
                {/* Civic clientId → Civic Dashboard’dan */}
                <CivicAuthProvider clientId={import.meta.env.VITE_CIVIC_CLIENT_ID} initialChain={base}>
                    <AutoConnect>{children}</AutoConnect>
                </CivicAuthProvider>
            </WagmiProvider>
        </QueryClientProvider>
    );
}

function AutoConnect({ children }: { children: React.ReactNode }) {
    // girişten sonra gömülü cüzdanı otomatik oluşturup bağlar
    useAutoConnect();
    return children;
}
