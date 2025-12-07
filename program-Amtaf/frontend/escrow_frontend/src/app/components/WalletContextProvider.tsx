"use client";

import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
//import { getPhantomWallet } from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from "@solana/web3.js";
import { useMemo } from "react";
import ClientOnly from "./ClientOnly";
import dynamic from "next/dynamic";

// Load WalletMultiButton only on client
const WalletMultiButton = dynamic(
    async () => (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
    { ssr: false }
);

export const ConnectButton = () => {
    return (
        <ClientOnly>
            <WalletMultiButton />
        </ClientOnly>
    );
};

export const WalletContextProvider = ({ children }: { children: React.ReactNode }) => {
    const endpoint = process.env.NEXT_PUBLIC_CLUSTER ?? clusterApiUrl("devnet");

    const wallets = useMemo(() => [], []);

    return (
        <ClientOnly>
            <ConnectionProvider endpoint={endpoint}>
                <WalletProvider wallets={wallets} autoConnect>
                    <WalletModalProvider>
                        {children}
                    </WalletModalProvider>
                </WalletProvider>
            </ConnectionProvider>
        </ClientOnly>
    );
};
