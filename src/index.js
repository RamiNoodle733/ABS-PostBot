/**
 * ABS-PostBot Main Entry Point
 * Social media automation for Animal Battle Stats
 * 
 * Posts custom-generated stat card images with short captions
 */

import 'dotenv/config';
import { parseArgs } from 'util';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Ensure required directories exist
const dirs = ['../logs', '../generated', '../assets'];
for (const dir of dirs) {
  const fullPath = path.join(__dirname, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
}

// API
import api from './utils/api.js';

// Image generator
import imageGen from './utils/imageGenerator.js';

// Platform modules
import discord from './platforms/discord.js';
import twitter from './platforms/twitter.js';

// Utilities
import { getStats } from './utils/logger.js';

// Short captions for Twitter (280 char limit)
const TWITTER_CAPTIONS = {
  spotlight: [
    '{animal} Combat Stats\n\n⚔️ ATK: {attack} | 🛡️ DEF: {defense}\n⚡ Power: {power}/100\n\n{url}',
    '{animal} | Power Rating: {power}/100\n\nFull stats: {url}',
    '📊 {animal} Stats\n\nPower Score: {power}/100 | {tier}\n\n{url}'
  ],
  matchup: [
    '{animal1} vs {animal2}\n\n⚔️ {power1} vs {power2}\n\nWho wins? {url}',
    'Battle: {animal1} ({power1}) vs {animal2} ({power2})\n\n{url}'
  ],
  rankings: [
    '🏆 Power Rankings\n\n1. {top1}\n2. {top2}\n3. {top3}\n\nFull list: {url}',
    'Top 3 Most Powerful Animals:\n\n🥇 {top1}\n🥈 {top2}\n🥉 {top3}\n\n{url}'
  ],
  funfact: [
    '{animal}: {stat} {value}/100\n\n{url}',
    '📊 {animal} ranks top {percentile}% for {stat}\n\n{url}'
  ]
};

// Caption templates - short, engaging, SEO-friendly (Discord)
const CAPTIONS = {
  spotlight: [
    '**{animal}** - Combat Statistics Analysis\n\nPower Score: **{power}/100** | Class: {class}\n\n🔗 Full profile: {url}',
    '**{animal}** Statistical Breakdown\n\n⚔️ Attack: {attack} | 🛡️ Defense: {defense} | ⚡ Power: {power}\n\n{url}',
    '📊 **{animal}** | Power Rating: **{power}/100**\n\nOne of {tier} in the Animal Battle Stats database.\n\n{url}',
    '**{animal}** Combat Profile\n\nRanked as {tier} with {power}/100 power score.\n\n🔗 {url}'
  ],
  matchup: [
    '**{animal1} vs {animal2}** - Who would win?\n\n⚔️ {animal1}: {power1} | {animal2}: {power2}\n\n🔗 Compare: {url}',
    '**Battle Analysis: {animal1} vs {animal2}**\n\nStatistical breakdown shows {verdict}.\n\n{url}',
    '**{animal1}** ({power1}) vs **{animal2}** ({power2})\n\nHead-to-head statistical comparison.\n\n🔗 {url}',
    '⚔️ **{animal1} vs {animal2}** ⚔️\n\nPower Scores: {power1} vs {power2}\n\nWho wins? {url}'
  ],
  rankings: [
    '🏆 **Power Rankings** - Top 10 Most Powerful Animals\n\n#1 {top1} ({score1}) leads the pack.\n\n🔗 Full rankings: {url}',
    '📊 **Animal Battle Stats Power Rankings**\n\nTop 3: {top1}, {top2}, {top3}\n\n{url}',
    '**Weekly Power Rankings Update**\n\n🥇 {top1} | 🥈 {top2} | 🥉 {top3}\n\nFull list: {url}'
  ],
  funfact: [
    '📊 **{animal}** has **{stat}: {value}/100**\n\n{fact}\n\n🔗 {url}',
    '**Statistical Insight: {animal}**\n\n{fact}\n\n{url}',
    '🔬 **{animal}** ranks in the top {percentile}% for {stat}.\n\n{url}'
  ]
};

/**
 * Parse command line arguments
 */
function parseArguments() {
  try {
    const { values } = parseArgs({
      options: {
        type: { type: 'string', short: 't' },
        platform: { type: 'string', short: 'p' },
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
  npm run post:spotlight     Post animal spotlight image
  npm run post:matchup       Post VS matchup image
  npm run post:rankings      Post power rankings image
  npm run post:funfact       Post a fun fact image
  npm run dry-run            Test without posting

Options:
  --type, -t <type>         Content type: spotlight, matchup, rankings, funfact
  --platform, -p <platform> Platform: discord (default)
  --dry-run, -d             Don't actually post, just preview
  --help, -h                Show this help

Examples:
  npm start -- --type=spotlight
  npm start -- --type=matchup --dry-run
  `);
}

/**
 * Pick random template
 */
function pickTemplate(templates) {
  return templates[Math.floor(Math.random() * templates.length)];
}

/**
 * Get tier label
 */
function getTierLabel(power) {
  if (power >= 85) return 'an S-Tier apex predator';
  if (power >= 75) return 'an A-Tier predator';
  if (power >= 60) return 'a B-Tier combatant';
  if (power >= 45) return 'a C-Tier animal';
  return 'a D-Tier creature';
}

/**
 * Post spotlight image
 */
async function postSpotlight(options = {}) {
  console.log('\n=== Generating Animal Spotlight ===\n');
  
  // Get an interesting animal
  const animal = await api.getInterestingAnimal();
  const power = api.calculatePowerScore(animal);
  const url = api.getStatsPageUrl(animal);
  
  console.log(`Animal: ${animal.name}`);
  console.log(`Power Score: ${power}/100`);
  
  // Generate image
  const { buffer, filename } = await imageGen.generateSpotlightImage(animal);
  
  // Create caption
  const caption = pickTemplate(CAPTIONS.spotlight)
    .replace(/{animal}/g, animal.name)
    .replace(/{power}/g, Math.round(power))
    .replace(/{class}/g, animal.class || 'Unknown')
    .replace(/{attack}/g, Math.round(animal.attack))
    .replace(/{defense}/g, Math.round(animal.defense))
    .replace(/{tier}/g, getTierLabel(power))
    .replace(/{url}/g, url);
  
  console.log(`Caption: ${caption}\n`);
  
  const results = {};
  
  // Post to Discord
  console.log('--- Posting to Discord ---');
  results.discord = await discord.postImageToDiscord(buffer, caption, {
    type: 'spotlight',
    filename,
    dryRun: options.dryRun
  });
  
  // Post to Twitter (shorter caption)
  console.log('--- Posting to Twitter ---');
  const twitterCaption = pickTemplate(TWITTER_CAPTIONS.spotlight)
    .replace(/{animal}/g, animal.name)
    .replace(/{power}/g, Math.round(power))
    .replace(/{attack}/g, Math.round(animal.attack))
    .replace(/{defense}/g, Math.round(animal.defense))
    .replace(/{tier}/g, power >= 70 ? 'S-Tier' : power >= 50 ? 'A-Tier' : 'B-Tier')
    .replace(/{url}/g, url);
  
  results.twitter = await twitter.postImageToTwitter(buffer, twitterCaption, {
    type: 'spotlight',
    dryRun: options.dryRun
  });
  
  return { animal: animal.name, power, results };
}

/**
 * Post matchup image
 */
async function postMatchup(options = {}) {
  console.log('\n=== Generating VS Matchup ===\n');
  
  // Get two random animals
  const { animal1, animal2 } = await api.getRandomMatchup();
  const power1 = api.calculatePowerScore(animal1);
  const power2 = api.calculatePowerScore(animal2);
  const url = api.getCompareUrl(animal1, animal2);
  
  console.log(`Matchup: ${animal1.name} vs ${animal2.name}`);
  console.log(`Power Scores: ${power1} vs ${power2}`);
  
  // Generate image
  const { buffer, filename } = await imageGen.generateMatchupImage(animal1, animal2);
  
  // Determine verdict
  const diff = power1 - power2;
  let verdict;
  if (Math.abs(diff) <= 5) verdict = 'a statistical toss-up';
  else if (diff > 15) verdict = `${animal1.name} favored`;
  else if (diff > 0) verdict = `slight edge to ${animal1.name}`;
  else if (diff < -15) verdict = `${animal2.name} favored`;
  else verdict = `slight edge to ${animal2.name}`;
  
  // Create caption
  const caption = pickTemplate(CAPTIONS.matchup)
    .replace(/{animal1}/g, animal1.name)
    .replace(/{animal2}/g, animal2.name)
    .replace(/{power1}/g, Math.round(power1))
    .replace(/{power2}/g, Math.round(power2))
    .replace(/{verdict}/g, verdict)
    .replace(/{url}/g, url);
  
  console.log(`Caption: ${caption}\n`);
  
  const results = {};
  
  // Post to Discord
  console.log('--- Posting to Discord ---');
  results.discord = await discord.postImageToDiscord(buffer, caption, {
    type: 'matchup',
    filename,
    dryRun: options.dryRun
  });
  
  // Post to Twitter
  console.log('--- Posting to Twitter ---');
  const twitterCaption = pickTemplate(TWITTER_CAPTIONS.matchup)
    .replace(/{animal1}/g, animal1.name)
    .replace(/{animal2}/g, animal2.name)
    .replace(/{power1}/g, Math.round(power1))
    .replace(/{power2}/g, Math.round(power2))
    .replace(/{url}/g, url);
  
  results.twitter = await twitter.postImageToTwitter(buffer, twitterCaption, {
    type: 'matchup',
    dryRun: options.dryRun
  });
  
  return { animals: [animal1.name, animal2.name], results };
}

/**
 * Post rankings image
 */
async function postRankings(options = {}) {
  console.log('\n=== Generating Power Rankings ===\n');
  
  // Get all animals and sort by power
  const allAnimals = await api.getAllAnimals();
  const ranked = allAnimals
    .map(a => ({ ...a, powerScore: api.calculatePowerScore(a) }))
    .sort((a, b) => b.powerScore - a.powerScore)
    .slice(0, 10);
  
  console.log('Top 3:');
  ranked.slice(0, 3).forEach((a, i) => {
    console.log(`  ${i + 1}. ${a.name} (${a.powerScore})`);
  });
  
  // Generate image
  const { buffer, filename } = await imageGen.generateRankingsImage(ranked);
  
  // Create caption
  const caption = pickTemplate(CAPTIONS.rankings)
    .replace(/{top1}/g, ranked[0].name)
    .replace(/{top2}/g, ranked[1].name)
    .replace(/{top3}/g, ranked[2].name)
    .replace(/{score1}/g, ranked[0].powerScore)
    .replace(/{url}/g, 'https://animalbattlestats.com/rankings');
  
  console.log(`Caption: ${caption}\n`);
  
  const results = {};
  
  // Post to Discord
  console.log('--- Posting to Discord ---');
  results.discord = await discord.postImageToDiscord(buffer, caption, {
    type: 'rankings',
    filename,
    dryRun: options.dryRun
  });
  
  // Post to Twitter
  console.log('--- Posting to Twitter ---');
  const twitterCaption = pickTemplate(TWITTER_CAPTIONS.rankings)
    .replace(/{top1}/g, ranked[0].name)
    .replace(/{top2}/g, ranked[1].name)
    .replace(/{top3}/g, ranked[2].name)
    .replace(/{url}/g, 'https://animalbattlestats.com/rankings');
  
  results.twitter = await twitter.postImageToTwitter(buffer, twitterCaption, {
    type: 'rankings',
    dryRun: options.dryRun
  });
  
  return { topAnimal: ranked[0].name, results };
}

/**
 * Post fun fact image
 */
async function postFunFact(options = {}) {
  console.log('\n=== Generating Fun Fact ===\n');
  
  // Get an interesting animal
  const animal = await api.getInterestingAnimal();
  const url = api.getStatsPageUrl(animal);
  
  // Find the highest stat
  const stats = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
  let highestStat = 'attack';
  let highestValue = 0;
  
  for (const stat of stats) {
    if (animal[stat] > highestValue) {
      highestValue = animal[stat];
      highestStat = stat;
    }
  }
  
  // Calculate percentile
  const allAnimals = await api.getAllAnimals();
  const percentile = Math.round(
    (allAnimals.filter(a => (a[highestStat] || 0) < highestValue).length / allAnimals.length) * 100
  );
  
  console.log(`Animal: ${animal.name}`);
  console.log(`Highlight: ${highestStat} = ${Math.round(highestValue)} (top ${100 - percentile}%)`);
  
  // Create fact text
  const factText = `With a ${highestStat} rating of ${Math.round(highestValue)}/100, the ${animal.name} ranks in the top ${100 - percentile}% of all species in the database for this attribute.`;
  
  // Generate image
  const { buffer, filename } = await imageGen.generateFunFactImage(animal, factText, highestStat);
  
  // Create caption
  const caption = pickTemplate(CAPTIONS.funfact)
    .replace(/{animal}/g, animal.name)
    .replace(/{stat}/g, highestStat)
    .replace(/{value}/g, Math.round(highestValue))
    .replace(/{percentile}/g, 100 - percentile)
    .replace(/{fact}/g, factText)
    .replace(/{url}/g, url);
  
  console.log(`Caption: ${caption}\n`);
  
  const results = {};
  
  // Post to Discord
  console.log('--- Posting to Discord ---');
  results.discord = await discord.postImageToDiscord(buffer, caption, {
    type: 'funfact',
    filename,
    dryRun: options.dryRun
  });
  
  // Post to Twitter
  console.log('--- Posting to Twitter ---');
  const twitterCaption = pickTemplate(TWITTER_CAPTIONS.funfact)
    .replace(/{animal}/g, animal.name)
    .replace(/{stat}/g, highestStat.toUpperCase())
    .replace(/{value}/g, Math.round(highestValue))
    .replace(/{percentile}/g, 100 - percentile)
    .replace(/{url}/g, url);
  
  results.twitter = await twitter.postImageToTwitter(buffer, twitterCaption, {
    type: 'funfact',
    dryRun: options.dryRun
  });
  
  return { animal: animal.name, stat: highestStat, results };
}

/**
 * Main entry point
 */
async function main() {
  const args = parseArguments();
  
  if (args.help) {
    showHelp();
    process.exit(0);
  }
  
  console.log('========================================');
  console.log('  ABS-PostBot - Animal Battle Stats');
  console.log('========================================');
  
  const isDryRun = args['dry-run'] || process.env.DRY_RUN === 'true';
  const contentType = args.type || process.env.CONTENT_TYPE || 'spotlight';
  
  // Check for Discord webhook
  if (!process.env.DISCORD_WEBHOOK_URL && !isDryRun) {
    console.error('\n⚠️  DISCORD_WEBHOOK_URL not configured!');
    console.error('Set it in your .env file or as a GitHub Secret.');
    console.error('See README.md for setup instructions.\n');
    process.exit(1);
  }
  
  if (isDryRun) {
    console.log('\n*** DRY RUN MODE - No actual posts will be made ***\n');
  }
  
  console.log(`Content Type: ${contentType}`);
  
  const options = { dryRun: isDryRun };
  let result;
  
  try {
    switch (contentType) {
      case 'spotlight':
        result = await postSpotlight(options);
        break;
      case 'matchup':
        result = await postMatchup(options);
        break;
      case 'rankings':
        result = await postRankings(options);
        break;
      case 'funfact':
        result = await postFunFact(options);
        break;
      default:
        console.error(`Unknown content type: ${contentType}`);
        process.exit(1);
    }
    
    console.log('\n=== Results ===');
    if (result.results) {
      if (result.results.discord?.success) console.log('✓ Discord: Posted successfully');
      else if (result.results.discord?.skipped) console.log('⊘ Discord: Skipped (not configured)');
      else console.log('✗ Discord: Failed');
      
      if (result.results.twitter?.success) console.log('✓ Twitter: Posted successfully');
      else if (result.results.twitter?.skipped) console.log('⊘ Twitter: Skipped (not configured)');
      else console.log('✗ Twitter: Failed or not configured');
    } else {
      console.log(result.result?.success ? '✓ Posted successfully' : '✗ Failed');
    }
    
    // Show stats
    const stats = await getStats();
    console.log(`\nTotal posts logged: ${stats.total}`);
    console.log(`Last 24 hours: ${stats.last24Hours}`);
    
  } catch (error) {
    console.error('\n=== Error ===');
    console.error(error.message);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
