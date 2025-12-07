"use client";

import { AnchorProvider, BN, Program } from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import idl from "@/idl/escrow.json";

// Pull Program ID from .env
const PROGRAM_ID = new PublicKey(process.env.NEXT_PUBLIC_PROGRAM_ID!);

// Derive PDA (escrow account)
export async function derivePDA(initializer: PublicKey) {
    return PublicKey.findProgramAddressSync(
        [Buffer.from("escrow"), initializer.toBuffer()],
        PROGRAM_ID
    );
}

// Load program instance
export function getProgram(provider: AnchorProvider) {
    return new Program(idl as any, PROGRAM_ID, provider);
}
