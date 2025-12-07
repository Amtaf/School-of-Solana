"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useAnchorProgram } from "../hooks/useAnchor";
import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";

/* Helper: convert lamports → SOL */
function lamportsToSol(l: number) {
  return l / anchor.web3.LAMPORTS_PER_SOL;
}

/* Helper: safe BN conversion from SOL (supports fractional SOL) */
function solToBnLamports(sol: number) {
  // multiply then round down to integer lamports
  const lamports = Math.floor(sol * anchor.web3.LAMPORTS_PER_SOL);
  return new BN(lamports);
}

export default function EscrowPanel() {
  const { connection } = useConnection();
  const wallet = useWallet();

  useEffect(() => {
    console.log("WALLET DEBUG:", {
        connected: wallet.connected,
        publicKey: wallet.publicKey?.toBase58(),
        hasSignTx: !!wallet.signTransaction,
        hasSignAll: !!wallet.signAllTransactions,
    });
}, [wallet]);


  // UI State
  const [status, setStatus] = useState<string>("idle");
  const [escrowPda, setEscrowPda] = useState<PublicKey | null>(null);
  const [escrowState, setEscrowState] = useState<any>(null);
  const [amountSol, setAmountSol] = useState<number>(0.5);
  const [receiver, setReceiver] = useState<string>("");

  // Get Anchor provider + program from your hook
  const { provider, program } = useAnchorProgram();

   useEffect(() => {
    console.log("ANCHOR DEBUG:", {
        provider: provider ? "OK" : "NULL",
        program: program ? "OK" : "NULL",
        programId: process.env.NEXT_PUBLIC_PROGRAM_ID,
    });
}, [provider, program]);



  /* ==========================================================
     PDA DERIVATION (ESCROW_SEED + initializer + receiver)
  =========================================================== */
  const computePda = useCallback(
    (initializer: PublicKey, receiverKey: PublicKey) => {
      // choose program id from program instance if available, otherwise fall back to env
      const programId = program?.programId ?? new PublicKey(process.env.NEXT_PUBLIC_PROGRAM_ID!);
      return PublicKey.findProgramAddressSync(
        [
          Buffer.from("ESCROW_SEED"),
          initializer.toBuffer(),
          receiverKey.toBuffer(),
        ],
        programId
      );
    },
    [program]
  );

  /* ==========================================================
     Load an existing escrow from chain
  =========================================================== */
  async function loadEscrow(pda: PublicKey) {
    if (!program) {
      setStatus("Program not available");
      return;
    }

    try {
      // fetch may throw if account doesn't exist
      const state = await program.account.escrow.fetch(pda);
      setEscrowState(state);
      setEscrowPda(pda);
      setStatus("Escrow loaded");
    } catch (err) {
      // clear state if not found
      setEscrowState(null);
      setEscrowPda(null);
      setStatus("No escrow found for PDA");
    }
  }

  /* ==========================================================
     Initialize escrow
  =========================================================== */
  async function handleInitialize() {
    if (!wallet?.publicKey || !program) {
      setStatus("Connect wallet first");
      return;
    }

    if (!receiver) {
      setStatus("Set receiver public key first");
      return;
    }

    try {
      const receiverKey = new PublicKey(receiver);
      const [pda] = computePda(wallet.publicKey, receiverKey);

      setStatus("Initializing escrow…");

      // convert SOL -> lamports BN
      const amountLamportsBn = solToBnLamports(amountSol);

      // NOTE: your IDL/instruction names include underscores. Use the method name that works for your generated client.
      // The code below keeps the underscore style used in your project.
      const tx = await program.methods
        ._initializeEscrow(amountLamportsBn)
        .accounts({
          initializer: wallet.publicKey,
          receiver: receiverKey,
          escrow: pda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setStatus("Initialized — tx: " + tx);
      // load the newly-initialized escrow
      await loadEscrow(pda);
    } catch (err: any) {
      console.error("init err:", err);
      setStatus("Init failed: " + (err?.message ?? String(err)));
    }
  }

  /* ==========================================================
     Deposit funds
  =========================================================== */
  async function handleDeposit() {
    if (!program || !wallet?.publicKey || !escrowPda) {
      setStatus("Missing wallet or PDA (connect and load PDA first)");
      return;
    }

    try {
      setStatus("Depositing…");

      const tx = await program.methods
        ._depositEscrow()
        .accounts({
          initializer: wallet.publicKey,
          escrow: escrowPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setStatus("Deposit tx: " + tx);
      await loadEscrow(escrowPda);
    } catch (err: any) {
      console.error("deposit err:", err);
      setStatus("Deposit failed: " + (err?.message ?? String(err)));
    }
  }

  /* ==========================================================
     Release funds
  =========================================================== */
  async function handleRelease() {
    if (!program || !wallet?.publicKey || !escrowPda || !escrowState) {
      setStatus("Missing wallet, PDA, or escrow state");
      return;
    }

    try {
      const receiverKey = new PublicKey(escrowState.receiver);

      setStatus("Releasing…");

      const tx = await program.methods
        ._releaseEscrow()
        .accounts({
          initializer: wallet.publicKey,
          receiver: receiverKey,
          escrow: escrowPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setStatus("Release tx: " + tx);
      await loadEscrow(escrowPda);
    } catch (err: any) {
      console.error("release err:", err);
      setStatus("Release failed: " + (err?.message ?? String(err)));
    }
  }

  /* ==========================================================
     Cancel escrow
  =========================================================== */
  async function handleCancel() {
    if (!program || !wallet?.publicKey || !escrowPda) {
      setStatus("Missing wallet or PDA");
      return;
    }

    try {
      setStatus("Cancelling…");

      const tx = await program.methods
        ._cancel_escrow()
        .accounts({
          initializer: wallet.publicKey,
          escrow: escrowPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setStatus("Cancel tx: " + tx);
      await loadEscrow(escrowPda);
    } catch (err: any) {
      console.error("cancel err:", err);
      setStatus("Cancel failed: " + (err?.message ?? String(err)));
    }
  }

  /* ==========================================================
     Auto-load escrow when receiver changes or wallet connects
  =========================================================== */
  useEffect(() => {
    if (!wallet?.publicKey || !receiver || !program) return;
    try {
      const receiverPk = new PublicKey(receiver);
      const [pda] = computePda(wallet.publicKey, receiverPk);
      loadEscrow(pda);
    } catch {
      // ignore invalid receiver format
    }
    // deliberately depend on wallet.publicKey, receiver and program
  }, [receiver, wallet?.publicKey?.toBase58(), program]);

  /* ==========================================================
     UI RENDER
  =========================================================== */
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-6">
        {/* LEFT PANEL — Initialize */}
        <div className="bg-[#071429] p-6 rounded-xl border border-[#122033]">
          <h2 className="text-lg font-semibold">Create / Initialize</h2>

          <label className="block mt-4 text-sm">Amount (SOL)</label>
          <input
            type="number"
            value={amountSol}
            onChange={(e) => setAmountSol(Number(e.target.value))}
            className="mt-1 w-full p-2 rounded bg-[#041027] outline-none"
          />

          <label className="block mt-4 text-sm">Receiver (pubkey)</label>
          <input
            value={receiver}
            onChange={(e) => setReceiver(e.target.value)}
            placeholder="Receiver public key"
            className="mt-1 w-full p-2 rounded bg-[#041027] outline-none"
          />

          <div className="flex gap-3 mt-4">
            <button onClick={handleInitialize} className="px-4 py-2 rounded bg-[#0b7fff]">
              Initialize
            </button>

            <button
              onClick={() => {
                if (!wallet?.publicKey) {
                  setStatus("Connect wallet");
                  return;
                }
                if (!receiver) {
                  setStatus("Enter receiver");
                  return;
                }
                try {
                  const [pda] = computePda(wallet.publicKey, new PublicKey(receiver));
                  setEscrowPda(pda);
                  loadEscrow(pda);
                } catch {
                  setStatus("Invalid receiver pk");
                }
              }}
              className="px-4 py-2 rounded bg-[#1f2937]"
            >
              Load PDA
            </button>
          </div>
        </div>

        {/* RIGHT PANEL — Escrow Info */}
        <div className="bg-[#071429] p-6 rounded-xl border border-[#122033]">
          <h2 className="text-lg font-semibold">Escrow Info</h2>

          <div className="mt-3 text-sm">
            <div>PDA: {escrowPda?.toBase58() ?? "—"}</div>
            <div className="mt-2">Initializer: {escrowState?.initializer?.toBase58() ?? " —"}</div>
            <div>Receiver: {escrowState?.receiver?.toBase58 ? escrowState.receiver.toBase58() : escrowState?.receiver ?? " —"}</div>
            <div>Amount: {escrowState ? lamportsToSol(Number(escrowState.amount)) + " SOL" : "—"}</div>
            <div>Released: {escrowState ? String(escrowState.is_released ?? escrowState.isReleased) : "—"}</div>
          </div>

          <div className="flex gap-3 mt-4">
            <button onClick={handleDeposit} className="px-4 py-2 rounded bg-[#0ba364]">
              Deposit (initializer)
            </button>
            <button onClick={handleRelease} className="px-4 py-2 rounded bg-[#ffb020]">
              Release (initializer)
            </button>
            <button onClick={handleCancel} className="px-4 py-2 rounded bg-[#ff4d6d]">
              Cancel (initializer)
            </button>
          </div>
        </div>
      </div>

      {/* STATUS BAR */}
      <div className="bg-[#071429] p-4 rounded border border-[#122033]">
        <div className="text-sm">Status: {status}</div>
      </div>
    </div>
  );
}
