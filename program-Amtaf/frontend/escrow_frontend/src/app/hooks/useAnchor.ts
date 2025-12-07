"use client";

import { useMemo } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { AnchorProvider, Program, Idl } from "@coral-xyz/anchor";
import { useWallet } from "@solana/wallet-adapter-react";

// ---- Load your IDL JSON ----
import idlJson from "@/idl/escrow.json"; 
const IDL = idlJson as Idl;
const PROGRAM_ID = new PublicKey(IDL.address);

// ---- Set your RPC URL ----
const RPC = process.env.NEXT_PUBLIC_RPC ?? "https://api.devnet.solana.com";

export function useAnchorProgram() {
    const wallet = useWallet();

    // ---- Create Solana connection ----
    const connection = useMemo(() => {
        return new Connection(RPC, {
            commitment: "processed",
        });
    }, []);

    // ---- FIXED Wallet Adapter Polyfill ----
    const anchorWallet = useMemo(() => {
        if (!wallet.publicKey || !wallet.signTransaction) return null;

        return {
            publicKey: wallet.publicKey,
            signTransaction: wallet.signTransaction,
            signAllTransactions: wallet.signAllTransactions 
                ? wallet.signAllTransactions
                : async (txs: any[]) => {
                    return Promise.all(txs.map(wallet.signTransaction));
                },
        };
    }, [
        wallet.publicKey,
        wallet.signTransaction,
        wallet.signAllTransactions,
    ]);

    // ---- Provider ----
    const provider = useMemo(() => {
        if (!anchorWallet) return null;

        return new AnchorProvider(connection, anchorWallet, {
            commitment: "processed",
        });
    }, [anchorWallet, connection]);

    // ---- Program ----
    const program = useMemo(() => {
        if (!provider) return null;

        try {
            return new Program(IDL, PROGRAM_ID, provider);
        } catch (err) {
            console.error("❌ Program creation failed:", err);
            return null;
        }
    }, [provider]);

    return {
        connection,
        provider,
        program,
        programId: PROGRAM_ID,
    };
}
