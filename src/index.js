/**
 * ABS-PostBot Main Entry Point
 * Social media automation for Animal Battle Stats
 */

import 'dotenv/config';
import { parseArgs } from 'util';

// Content generators
import { generateSpotlight, generateDiscordSpotlight } from './content/animalSpotlight.js';
import { generateMatchup, generateWhoWouldWinPost, generateDiscordMatchup } from './content/matchups.js';
import { generateRankings, generateDiscordRankings } from './content/rankings.js';
import { generateFunFact, generateDiscordFunFact } from './content/funFacts.js';

// Platform modules
import reddit from './platforms/reddit.js';
import discord from './platforms/discord.js';

// Utilities
import { wasPostedRecently, getStats } from './utils/logger.js';

/**
 * Parse command line arguments
 */
function parseArguments() {
  try {
    const { values } = parseArgs({
      options: {
        type: { type: 'string', short: 't' },
        platform: { type: 'string', short: 'p' },
        subreddit: { type: 'string', short: 's' },
        'dry-run': { type: 'boolean', short: 'd' },
        help: { type: 'boolean', short: 'h' }
      }
    });
    return values;
  } catch {
    return {};
  }
}

/**
 * Show help
 */
function showHelp() {
  console.log(`
ABS-PostBot - Animal Battle Stats Social Media Bot

Usage:
  npm start [options]
  npm run post:spotlight     Post daily animal spotlight
  npm run post:matchup       Post VS matchup
  npm run post:rankings      Post power rankings
  npm run post:funfact       Post a fun fact
  npm run dry-run            Test without posting

Options:
  --type, -t <type>         Content type: spotlight, matchup, rankings, funfact
  --platform, -p <platform> Platform: reddit, discord, all (default: all)
  --subreddit, -s <sub>     Specific subreddit (Reddit only)
  --dry-run, -d             Don't actually post, just preview
  --help, -h                Show this help

Examples:
  npm start -- --type=spotlight --platform=discord
  npm start -- --type=matchup --dry-run
  npm start -- --type=spotlight --subreddit=animals
  `);
}

/**
 * Post spotlight content
 */
async function postSpotlight(platforms, options = {}) {
  console.log('\\n=== Generating Animal Spotlight ===\\n');
  
  const content = await generateSpotlight();
  console.log(`Animal: ${content.animal}`);
  console.log(`Power Score: ${content.powerScore}/100`);
  console.log(`Title: ${content.title}\\n`);
  
  const results = [];
  
  if (platforms.includes('reddit')) {
    const subreddits = options.subreddit ? [options.subreddit] : ['animals', 'natureismetal'];
    
    for (const sub of subreddits) {
      try {
        const result = await reddit.postToReddit(sub, content.title, content.body, {
          type: 'spotlight',
          dryRun: options.dryRun
        });
        results.push({ platform: 'reddit', subreddit: sub, success: true, result });
      } catch (error) {
        results.push({ platform: 'reddit', subreddit: sub, success: false, error: error.message });
      }
    }
  }
  
  if (platforms.includes('discord')) {
    try {
      const discordContent = await generateDiscordSpotlight();
      discordContent.animal = content.animal; // Ensure we use same animal
      const result = await discord.postSpotlight(discordContent, { dryRun: options.dryRun });
      results.push({ platform: 'discord', success: true, result });
    } catch (error) {
      results.push({ platform: 'discord', success: false, error: error.message });
    }
  }
  
  return results;
}

/**
 * Post matchup content
 */
async function postMatchup(platforms, options = {}) {
  console.log('\\n=== Generating VS Matchup ===\\n');
  
  const content = await generateMatchup();
  console.log(`Matchup: ${content.animals.join(' vs ')}`);
  console.log(`Title: ${content.title}\\n`);
  
  const results = [];
  
  if (platforms.includes('reddit')) {
    const subreddits = options.subreddit ? [options.subreddit] : ['whowouldwin'];
    
    for (const sub of subreddits) {
      try {
        const result = await reddit.postToReddit(sub, content.title, content.body, {
          type: 'matchup',
          dryRun: options.dryRun
        });
        results.push({ platform: 'reddit', subreddit: sub, success: true, result });
      } catch (error) {
        results.push({ platform: 'reddit', subreddit: sub, success: false, error: error.message });
      }
    }
  }
  
  if (platforms.includes('discord')) {
    try {
      const discordContent = await generateDiscordMatchup();
      const result = await discord.postMatchup(discordContent, { dryRun: options.dryRun });
      results.push({ platform: 'discord', success: true, result });
    } catch (error) {
      results.push({ platform: 'discord', success: false, error: error.message });
    }
  }
  
  return results;
}

/**
 * Post rankings content
 */
async function postRankings(platforms, options = {}) {
  console.log('\\n=== Generating Power Rankings ===\\n');
  
  const content = await generateRankings(10);
  console.log(`Title: ${content.title}`);
  console.log(`Top 3: ${content.topAnimals.slice(0, 3).map(a => a.name).join(', ')}\\n`);
  
  const results = [];
  
  if (platforms.includes('reddit')) {
    const subreddits = options.subreddit ? [options.subreddit] : ['animals', 'dataisbeautiful'];
    
    for (const sub of subreddits) {
      try {
        let title = content.title;
        if (sub === 'dataisbeautiful') {
          title = '[OC] ' + title; // Required prefix
        }
        
        const result = await reddit.postToReddit(sub, title, content.body, {
          type: 'rankings',
          dryRun: options.dryRun
        });
        results.push({ platform: 'reddit', subreddit: sub, success: true, result });
      } catch (error) {
        results.push({ platform: 'reddit', subreddit: sub, success: false, error: error.message });
      }
    }
  }
  
  if (platforms.includes('discord')) {
    try {
      const discordContent = await generateDiscordRankings(10);
      const result = await discord.postRankings(discordContent, { dryRun: options.dryRun });
      results.push({ platform: 'discord', success: true, result });
    } catch (error) {
      results.push({ platform: 'discord', success: false, error: error.message });
    }
  }
  
  return results;
}

/**
 * Post fun fact content
 */
async function postFunFact(platforms, options = {}) {
  console.log('\\n=== Generating Fun Fact ===\\n');
  
  const content = await generateFunFact();
  console.log(`Animal: ${content.animal}`);
  console.log(`Fact Type: ${content.factType}`);
  console.log(`Title: ${content.title}\\n`);
  
  const results = [];
  
  if (platforms.includes('reddit')) {
    const subreddits = options.subreddit ? [options.subreddit] : ['animals'];
    
    for (const sub of subreddits) {
      try {
        const result = await reddit.postToReddit(sub, content.title, content.body, {
          type: 'funfact',
          dryRun: options.dryRun
        });
        results.push({ platform: 'reddit', subreddit: sub, success: true, result });
      } catch (error) {
        results.push({ platform: 'reddit', subreddit: sub, success: false, error: error.message });
      }
    }
  }
  
  if (platforms.includes('discord')) {
    try {
      const discordContent = await generateDiscordFunFact();
      const result = await discord.postFunFact(discordContent, { dryRun: options.dryRun });
      results.push({ platform: 'discord', success: true, result });
    } catch (error) {
      results.push({ platform: 'discord', success: false, error: error.message });
    }
  }
  
  return results;
}

/**
 * Main function
 */
async function main() {
  const args = parseArguments();
  
  if (args.help) {
    showHelp();
    return;
  }
  
  console.log('========================================');
  console.log('  ABS-PostBot - Animal Battle Stats');
  console.log('========================================');
  
  const dryRun = args['dry-run'] || process.env.DRY_RUN === 'true';
  if (dryRun) {
    console.log('\\n*** DRY RUN MODE - No actual posts will be made ***\\n');
  }
  
  // Determine platforms
  let platforms = ['reddit', 'discord'];
  if (args.platform && args.platform !== 'all') {
    platforms = [args.platform];
  }
  
  // Determine content type
  const contentType = args.type || 'spotlight';
  
  console.log(`Content Type: ${contentType}`);
  console.log(`Platforms: ${platforms.join(', ')}`);
  console.log(`Subreddit: ${args.subreddit || 'default'}`);
  
  // Check rate limiting
  const recentlyPosted = await wasPostedRecently(null, contentType, 4);
  if (recentlyPosted && !dryRun) {
    console.log(`\\nWarning: Similar content was posted in the last 4 hours.`);
    console.log('Consider waiting to avoid looking like spam.');
  }
  
  let results;
  
  try {
    switch (contentType) {
      case 'spotlight':
        results = await postSpotlight(platforms, { dryRun, subreddit: args.subreddit });
        break;
      case 'matchup':
        results = await postMatchup(platforms, { dryRun, subreddit: args.subreddit });
        break;
      case 'rankings':
        results = await postRankings(platforms, { dryRun, subreddit: args.subreddit });
        break;
      case 'funfact':
        results = await postFunFact(platforms, { dryRun, subreddit: args.subreddit });
        break;
      default:
        console.error(`Unknown content type: ${contentType}`);
        process.exit(1);
    }
    
    // Summary
    console.log('\\n=== Results Summary ===\\n');
    for (const result of results) {
      const status = result.success ? '✓' : '✗';
      const platform = result.subreddit ? `reddit/r/${result.subreddit}` : result.platform;
      console.log(`${status} ${platform}: ${result.success ? 'Success' : result.error}`);
    }
    
    // Stats
    const stats = await getStats();
    console.log(`\\nTotal posts logged: ${stats.total}`);
    console.log(`Last 24 hours: ${stats.last24Hours}`);
    
  } catch (error) {
    console.error('\\nFatal error:', error.message);
    process.exit(1);
  }
}

// Run
main().catch(console.error);
