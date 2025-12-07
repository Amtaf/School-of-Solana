//-------------------------------------------------------------------------------
///
/// TASK: Implement the remove reaction functionality for the Twitter program
///
/// Requirements:
/// - Verify that the tweet reaction exists and belongs to the reaction author
/// - Decrement the appropriate counter (likes or dislikes) on the tweet
/// - Close the tweet reaction account and return rent to reaction author
///
///-------------------------------------------------------------------------------
use anchor_lang::prelude::*;

use crate::errors::TwitterError;
use crate::states::*;

pub fn remove_reaction(ctx: Context<RemoveReactionContext>) -> Result<()> {
    // TODO: Implement remove reaction functionality
    let tweet = &mut ctx.accounts.tweet;
    let tweet_reaction = &ctx.accounts.tweet_reaction;
    //let tweet_reaction_author = ctx.accounts.reaction_author.key();

    match tweet_reaction.reaction {
        ReactionType::Like => {
            require!(tweet.likes > 0, TwitterError::MinLikesReached);
            tweet.likes -= 1;
            // tweet
            //     .likes
            //     .checked_sub(1)
            //     .ok_or(TwitterError::MinLikesReached)?;
        }
        ReactionType::Dislike => {
            // If there are no dislikes, fail with the specific error
            require!(tweet.dislikes > 0, TwitterError::MinDislikesReached);
            tweet.dislikes -= 1;
                // .dislikes
                // .checked_sub(1)
                // .ok_or(TwitterError::MinDislikesReached)?;
        }
    }
  
    Ok(())
}

#[derive(Accounts)]
pub struct RemoveReactionContext<'info> {
    // TODO: Add required account constraints
    #[account(mut)]
    pub reaction_author: Signer<'info>,
    #[account(mut,
        seeds = [
            TWEET_REACTION_SEED.as_bytes(),
            tweet_reaction.reaction_author.key().as_ref(),
            tweet.key().as_ref()
        ],
        bump = tweet_reaction.bump,
        close = reaction_author,
        has_one = reaction_author,
        //has_one = tweet
    )]
    //constraint = tweet_reaction.parent_tweet == tweet.key(),
    pub tweet_reaction: Account<'info, Reaction>,
    #[account(mut)]
    pub tweet: Account<'info, Tweet>,
}
