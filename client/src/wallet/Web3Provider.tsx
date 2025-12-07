import '@rainbow-me/rainbowkit/styles.css';

import { WagmiProvider } from "wagmi";
import { getDefaultConfig, RainbowKitProvider, darkTheme } from "@rainbow-me/rainbowkit";
import { mainnet, base, baseSepolia, sepolia } from "wagmi/chains";
import { http } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from 'react';

const config = getDefaultConfig({
    appName: "YourApp",
    projectId: import.meta.env.VITE_WC_PROJECT_ID!,
    chains: [base, mainnet, baseSepolia, sepolia],
    transports: {
        [base.id]: http(),
        [mainnet.id]: http(),
        [baseSepolia.id]: http(),
        [sepolia.id]: http(),
    },
    ssr: false,
});

const qc = new QueryClient();

export default function Web3Providers({ children }: { children: React.ReactNode }) {
    useEffect(() => {
    }, [])
    return (
        <WagmiProvider config={config}>
            <QueryClientProvider client={qc}>
                <RainbowKitProvider theme={darkTheme({ fontStack: "system" })}>
                    {children}
                </RainbowKitProvider>
            </QueryClientProvider>
        </WagmiProvider>
    );
}
