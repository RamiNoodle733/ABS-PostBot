/**
 * Reddit Platform Module
 * Posts content to Reddit using snoowrap
 * 
 * SETUP INSTRUCTIONS:
 * 
 * 1. Go to https://www.reddit.com/prefs/apps
 * 2. Scroll down and click "create another app..."
 * 3. Fill in the form:
 *    - Name: "ABS-PostBot" (or any name)
 *    - Select "script" (for personal use bots)
 *    - Description: "Animal Battle Stats social media bot"
 *    - About URL: https://animalbattlestats.com
 *    - Redirect URI: http://localhost:8080 (required but not used for script apps)
 * 4. Click "create app"
 * 5. Note down:
 *    - Client ID: The string under "personal use script" (looks like: AbCdEf12345)
 *    - Client Secret: The "secret" field
 * 6. Add to your .env file:
 *    - REDDIT_CLIENT_ID=<your client id>
 *    - REDDIT_CLIENT_SECRET=<your secret>
 *    - REDDIT_USERNAME=<your reddit username>
 *    - REDDIT_PASSWORD=<your reddit password>
 *    - REDDIT_USER_AGENT=ABS-PostBot/1.0.0 (by /u/<your_username>)
 */

import Snoowrap from 'snoowrap';
import { logPost } from '../utils/logger.js';

// Subreddit configurations
const SUBREDDITS = {
  whowouldwin: {
    name: 'whowouldwin',
    rules: 'Posts should be battle/comparison focused',
    flair: 'Animal',
    bestFor: ['matchup']
  },
  natureismetal: {
    name: 'natureismetal',
    rules: 'Focus on impressive/brutal nature content',
    flair: null,
    bestFor: ['spotlight', 'funfact']
  },
  animals: {
    name: 'animals',
    rules: 'General animal content',
    flair: null,
    bestFor: ['spotlight', 'rankings']
  },
  dataisbeautiful: {
    name: 'dataisbeautiful',
    rules: 'Must include data visualization, tag with [OC]',
    flair: 'OC',
    bestFor: ['rankings']
  }
};

let redditClient = null;

/**
 * Initialize Reddit client
 */
export function initReddit() {
  if (redditClient) return redditClient;
  
  const { 
    REDDIT_CLIENT_ID, 
    REDDIT_CLIENT_SECRET, 
    REDDIT_USERNAME, 
    REDDIT_PASSWORD,
    REDDIT_USER_AGENT 
  } = process.env;
  
  if (!REDDIT_CLIENT_ID || !REDDIT_CLIENT_SECRET || !REDDIT_USERNAME || !REDDIT_PASSWORD) {
    throw new Error('Reddit credentials not configured. See reddit.js for setup instructions.');
  }
  
  redditClient = new Snoowrap({
    userAgent: REDDIT_USER_AGENT || `ABS-PostBot/1.0.0 (by /u/${REDDIT_USERNAME})`,
    clientId: REDDIT_CLIENT_ID,
    clientSecret: REDDIT_CLIENT_SECRET,
    username: REDDIT_USERNAME,
    password: REDDIT_PASSWORD
  });
  
  // Rate limiting configuration
  redditClient.config({
    requestDelay: 1000,
    continueAfterRatelimitError: true,
    retryErrorCodes: [502, 503, 504, 522]
  });
  
  console.log('[Reddit] Client initialized');
  return redditClient;
}

/**
 * Post a text submission to Reddit
 * @param {string} subreddit - Subreddit name (without r/)
 * @param {string} title - Post title
 * @param {string} body - Post body (markdown)
 * @param {Object} options - Additional options
 * @returns {Promise<Object>} Submission result
 */
export async function postToReddit(subreddit, title, body, options = {}) {
  const client = initReddit();
  const isDryRun = process.env.DRY_RUN === 'true' || options.dryRun;
  
  console.log(`[Reddit] ${isDryRun ? '[DRY RUN] ' : ''}Posting to r/${subreddit}`);
  console.log(`[Reddit] Title: ${title}`);
  
  if (isDryRun) {
    console.log('[Reddit] Body preview:');
    console.log(body.substring(0, 500) + (body.length > 500 ? '...' : ''));
    
    const mockResult = {
      id: 'dry_run_' + Date.now(),
      name: 't3_dryrun',
      url: `https://reddit.com/r/${subreddit}/comments/dryrun`,
      dryRun: true
    };
    
    await logPost({
      platform: 'reddit',
      subreddit,
      title,
      type: options.type || 'unknown',
      url: mockResult.url,
      dryRun: true
    });
    
    return mockResult;
  }
  
  try {
    const submission = await client.getSubreddit(subreddit).submitSelfpost({
      title,
      text: body,
      sendReplies: options.sendReplies !== false
    });
    
    console.log(`[Reddit] Posted successfully: ${submission.url}`);
    
    await logPost({
      platform: 'reddit',
      subreddit,
      title,
      type: options.type || 'unknown',
      url: submission.url,
      postId: submission.id
    });
    
    return submission;
    
  } catch (error) {
    console.error(`[Reddit] Error posting to r/${subreddit}:`, error.message);
    
    // Handle common errors
    if (error.message.includes('RATELIMIT')) {
      const waitMatch = error.message.match(/(\d+) (minute|second)/);
      if (waitMatch) {
        console.error(`[Reddit] Rate limited. Try again in ${waitMatch[1]} ${waitMatch[2]}(s)`);
      }
    }
    
    throw error;
  }
}

/**
 * Post a link submission to Reddit
 * @param {string} subreddit 
 * @param {string} title 
 * @param {string} url 
 * @param {Object} options 
 */
export async function postLinkToReddit(subreddit, title, url, options = {}) {
  const client = initReddit();
  const isDryRun = process.env.DRY_RUN === 'true' || options.dryRun;
  
  console.log(`[Reddit] ${isDryRun ? '[DRY RUN] ' : ''}Posting link to r/${subreddit}`);
  console.log(`[Reddit] Title: ${title}`);
  console.log(`[Reddit] URL: ${url}`);
  
  if (isDryRun) {
    const mockResult = {
      id: 'dry_run_' + Date.now(),
      url: `https://reddit.com/r/${subreddit}/comments/dryrun`,
      dryRun: true
    };
    
    await logPost({
      platform: 'reddit',
      subreddit,
      title,
      type: options.type || 'link',
      linkUrl: url,
      dryRun: true
    });
    
    return mockResult;
  }
  
  try {
    const submission = await client.getSubreddit(subreddit).submitLink({
      title,
      url,
      sendReplies: options.sendReplies !== false
    });
    
    console.log(`[Reddit] Posted successfully: ${submission.url}`);
    
    await logPost({
      platform: 'reddit',
      subreddit,
      title,
      type: options.type || 'link',
      url: submission.url,
      linkUrl: url,
      postId: submission.id
    });
    
    return submission;
    
  } catch (error) {
    console.error(`[Reddit] Error posting link to r/${subreddit}:`, error.message);
    throw error;
  }
}

/**
 * Get best subreddits for a content type
 * @param {string} contentType 
 * @returns {Array<string>}
 */
export function getSubredditsForContent(contentType) {
  return Object.entries(SUBREDDITS)
    .filter(([_, config]) => config.bestFor.includes(contentType))
    .map(([name]) => name);
}

/**
 * Check if we can post to a subreddit (basic rate limit check)
 * @param {string} subreddit 
 */
export async function canPostToSubreddit(subreddit) {
  const client = initReddit();
  
  try {
    const sub = await client.getSubreddit(subreddit).fetch();
    
    // Check if we're banned or restricted
    if (sub.user_is_banned) {
      console.log(`[Reddit] User is banned from r/${subreddit}`);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error(`[Reddit] Error checking subreddit r/${subreddit}:`, error.message);
    return false;
  }
}

/**
 * Test Reddit connection
 */
export async function testConnection() {
  try {
    const client = initReddit();
    const me = await client.getMe();
    console.log(`[Reddit] Connected as: u/${me.name}`);
    console.log(`[Reddit] Karma: ${me.link_karma} link, ${me.comment_karma} comment`);
    return true;
  } catch (error) {
    console.error('[Reddit] Connection test failed:', error.message);
    return false;
  }
}

export default {
  initReddit,
  postToReddit,
  postLinkToReddit,
  getSubredditsForContent,
  canPostToSubreddit,
  testConnection,
  SUBREDDITS
};
