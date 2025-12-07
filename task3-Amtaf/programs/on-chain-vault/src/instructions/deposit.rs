//-------------------------------------------------------------------------------
///
/// TASK: Implement the deposit functionality for the on-chain vault
/// 
/// Requirements:
/// - Verify that the user has enough balance to deposit
/// - Verify that the vault is not locked
/// - Transfer lamports from user to vault using CPI (Cross-Program Invocation)
/// - Emit a deposit event after successful transfer
/// 
///-------------------------------------------------------------------------------

use anchor_lang::prelude::*;
use anchor_lang::solana_program::program::invoke;
use anchor_lang::solana_program::system_instruction::transfer;
use crate::state::Vault;
use crate::errors::VaultError;
use crate::events::DepositEvent;

#[derive(Accounts)]
pub struct Deposit<'info> {
    // TODO: Add required accounts and constraints
    
    #[account(mut)]
     pub user: Signer<'info>,

     #[account(mut)]
      pub vault: Account<'info, Vault>,

      ///The authority of the vault
      pub vault_authority: Signer<'info>,

      pub system_program: Program<'info, System>,  
}

pub fn _deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
    // TODO: Implement deposit functionality

    let vault = &mut ctx.accounts.vault;
    //let user = &ctx.accounts.user;
    let vault_ai = vault.to_account_info();
    let user_ai = ctx.accounts.user.to_account_info();

    //check vault is not locked
    require!(!vault.locked, VaultError::VaultLocked);
    //check user has enough balance
    let user_balance = **user_ai.lamports.borrow();
    require!(user_balance >= amount, VaultError::InsufficientBalance);
    //transfer lamports from user to vault using CPI
    let ix = transfer(&user_ai.key(), &vault_ai.key(), amount,);
    //invoke system program instruction directly
    invoke(&ix, &[user_ai.clone(), 
    vault_ai.clone(), 
    ctx.accounts.system_program.to_account_info(),
    ],
)?;    

    //emit deposit event
    emit!(DepositEvent{
        amount,
        user: ctx.accounts.user.key(),
        vault: ctx.accounts.vault.key(),
    });
    Ok(())
}