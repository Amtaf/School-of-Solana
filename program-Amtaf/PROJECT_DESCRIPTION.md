# Freelance Escrow dApp (Solana)

### 🔗 Live Frontend  
**URL:** _[Add your deployed website link here]_

### 🔑 Solana Program ID  
**Program ID:** 9JkhmwBvJ4kU9V8Ggu2HXXZkRZsqyZmNpd7HbnChbnkU

---

## 🚀 Project Overview

The **Freelance Escrow dApp** is a decentralized payment protection system built on the Solana blockchain.  
It allows **clients** and **freelancers** to securely manage work payments using an on-chain escrow PDA (Program Derived Address).

Funds are only released when the client authorizes it, ensuring a trust-minimized workflow without intermediaries.

This project demonstrates real-world Solana development concepts including:

- PDA derivation  
- Secure lamport transfers  
- On-chain state management  
- Custom error handling  
- Wallet-connected frontend with Anchor integration  

---

## ✨ Key Features

### 🔹 Initialize Escrow
A client creates an escrow account, specifying:
- The freelancer (receiver pubkey)
- The amount to be locked

### 🔹 Deposit Funds
Client deposits SOL directly into the escrow PDA.

### 🔹 Release Funds
Once work is completed, the client can release funds to the freelancer.

### 🔹 Cancel Escrow
If the escrow is **not funded**, the client can cancel it and close the account.

### 🔹 Real-time On-chain State Tracking
The dApp displays:
- Escrow PDA
- Amount
- Initializer
- Receiver
- Release status

---

## 🏗 Program Architecture

The Solana program contains four core instructions that manage the escrow lifecycle.

### 📌 Instructions

| Instruction          | Description |
|----------------------|-------------|
| **_initialize_escrow** | Creates a PDA escrow account with amount + participants |
| **_deposit_escrow**   | Transfers lamports to the escrow PDA |
| **_release_escrow**   | Releases funds to the freelancer and marks as released |
| **_cancel_escrow**    | Closes escrow if unfunded |

---

## 🔐 PDA Structure

The escrow PDA is derived using:

["ESCROW_SEED", initializer_pubkey, receiver_pubkey]

This ensures:

- Uniqueness per (client, freelancer) pair  
- Deterministic address generation  
- Tamper-proof escrow state  

---

## 📦 On-Chain Account Structure

```rust
#[account]
pub struct Escrow {
    pub initializer: Pubkey,   // Wallet creating the escrow
    pub receiver: Pubkey,      // Freelancer receiving payment
    pub amount: u64,           // Amount locked in escrow
    pub bump: u8,              // PDA bump
    pub is_released: bool,     // True if escrow has been paid out
}

```

## 🧪Testing

### Happy Paths:

 ✔Initialize escrow account

 ✔ Deposit to escrow PDA

 ✔ Release funds from escrow to receiver

 ✔Cancel escrow and refunds initializer (Order - independent)
  

 ### Unhappy paths:

 ✔Fails when trying to release escrow twice

 ✔ Fails when non-initializer tries to cancel escrow

 ✔Fails when non-initializer tries to release escrow

 ✔ Fails when trying to cancel escrow twice

 ✔Fails when trying to cancel already released escrow

 ### Run Tests
```rust
anchor test
```

## 🛠 Tech Stack
### Backend (on-chain program)

- Rust

- Anchor Framework

- Solana Web3

### Frontend

- Next.js

- React

- Solana Wallet Adapter

- Anchor TS
- 
## 📚 Learning Outcomes

While building this project:

- Mastered PDA derivation rules

- Understood secure lamport transfers

- Fixed IDL consistency issues between frontend & program

- Implemented strict authorization logic

- Designed an end-to-end escrow workflow

- Learned how to upgrade IDLs and deploy programs safely

## 📝 Notes for Evaluators

This is a real-world escrow implementation designed for freelance use cases.
The program handles edge cases securely using custom errors and strict account validation.
This project pushed me deeper into the Solana + Anchor development stack than any previous work.
My biggest challenge was ensuring consistency between the on-chain program, the IDL, and the frontend Anchor client.

Early versions of the escrow program produced a valid IDL, but the frontend rejected it due to:

- Structural differences between the deployed program and the local IDL

- Old PDAs and instruction signatures lingering from previous builds

- Anchor upgrades generating silent mismatches

These issues caused persistent frontend errors such as:

- program = null
