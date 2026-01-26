/**
 * Animal Spotlight Content Generator
 * Creates daily spotlight posts featuring a single animal's stats
 */

import api from '../utils/api.js';

// Professional, data-driven title templates
const TITLE_TEMPLATES = [
  '{animal} Combat Statistics and Battle Analysis',
  '{animal}: Complete Statistical Breakdown',
  'Animal Battle Stats Profile: {animal}',
  '{animal} Power Analysis - Apex Predator Database',
  'Statistical Analysis: {animal} Combat Capabilities',
  '{animal} Battle Rating and Performance Metrics',
  'Predator Profile: {animal} Statistical Overview',
  '{animal} - Comprehensive Battle Statistics'
];

// Body templates with professional tone
const BODY_TEMPLATES = [
  `According to the Animal Battle Stats database, the {animal} demonstrates notable combat capabilities across multiple statistical categories.

**{animal} Battle Statistics:**
- Attack Power: {attack}/100
- Defense Rating: {defense}/100
- Agility Score: {agility}/100
- Stamina Index: {stamina}/100
- Intelligence Rating: {intelligence}/100
- Special Ability: {special}/100

**Overall Power Score: {powerScore}/100**

{analysis}

{tierNote}

Full statistical breakdown and comparison tools available at: {url}

Source: Animal Battle Stats Database - animalbattlestats.com`,

  `The Animal Battle Stats database provides a comprehensive analysis of {animal} combat capabilities based on documented behavioral and physical attributes.

**Statistical Profile:**
| Attribute | Rating |
|-----------|--------|
| Attack | {attack}/100 |
| Defense | {defense}/100 |
| Agility | {agility}/100 |
| Stamina | {stamina}/100 |
| Intelligence | {intelligence}/100 |
| Special | {special}/100 |

**Composite Power Rating: {powerScore}/100**

{analysis}

Compare {animal} against other species using the interactive comparison tool: {url}

Data source: animalbattlestats.com`,

  `Statistical analysis of {animal} from the Animal Battle Stats predator database.

**Combat Metrics:**
- **Offensive Capability (Attack):** {attack}/100
- **Defensive Resilience:** {defense}/100
- **Movement Speed (Agility):** {agility}/100
- **Endurance (Stamina):** {stamina}/100
- **Tactical Intelligence:** {intelligence}/100
- **Unique Abilities (Special):** {special}/100

**Calculated Power Index: {powerScore}**

{analysis}

View complete profile and head-to-head matchup data: {url}

Reference: Animal Battle Stats - animalbattlestats.com`
];

/**
 * Generate analysis text based on stats
 * Stats are at root level of animal object: animal.attack, animal.defense, etc.
 */
function generateAnalysis(animal) {
  const stats = {
    attack: animal.attack,
    defense: animal.defense,
    agility: animal.agility,
    stamina: animal.stamina,
    intelligence: animal.intelligence,
    special: animal.special
  };
  const analyses = [];
  
  // Find highest stat
  const statEntries = Object.entries(stats).filter(([k, v]) => v !== undefined);
  if (statEntries.length > 0) {
    const [highestStat, highestValue] = statEntries.reduce((a, b) => a[1] > b[1] ? a : b);
    const statNames = {
      attack: 'offensive capability',
      defense: 'defensive resilience',
      agility: 'speed and maneuverability',
      stamina: 'endurance capacity',
      intelligence: 'tactical intelligence',
      special: 'unique special abilities'
    };
    
    if (highestValue >= 85) {
      analyses.push(`The ${animal.name} exhibits exceptional ${statNames[highestStat] || highestStat}, ranking in the top tier among analyzed species.`);
    } else if (highestValue >= 70) {
      analyses.push(`Notable strength in ${statNames[highestStat] || highestStat} places this species above average in direct confrontations.`);
    }
  }
  
  // Attack analysis
  if (animal.attack >= 90) {
    analyses.push('This species demonstrates apex-level predatory capabilities with attack metrics surpassing 90% of catalogued animals.');
  } else if (animal.attack >= 75) {
    analyses.push('Above-average offensive capability makes this a formidable opponent in most matchup scenarios.');
  }
  
  // Defense analysis
  if (animal.defense >= 85) {
    analyses.push('Superior defensive attributes provide significant damage mitigation in combat situations.');
  }
  
  // Speed analysis
  if (animal.agility >= 85) {
    analyses.push('High agility rating indicates exceptional evasion capability and pursuit effectiveness.');
  }
  
  // Intelligence analysis
  if (animal.intelligence >= 80) {
    analyses.push('Elevated intelligence metrics suggest advanced hunting strategies and problem-solving abilities.');
  }
  
  if (analyses.length === 0) {
    analyses.push('This species presents a balanced statistical profile suitable for various combat scenarios.');
  }
  
  return analyses.join(' ');
}

/**
 * Generate tier note based on power score
 */
function getTierNote(powerScore) {
  if (powerScore >= 85) {
    return '**Classification: S-Tier Apex Predator** - Among the most dangerous species in the database.';
  } else if (powerScore >= 75) {
    return '**Classification: A-Tier Predator** - High-threat species with significant combat potential.';
  } else if (powerScore >= 60) {
    return '**Classification: B-Tier** - Capable combatant with notable strengths.';
  } else if (powerScore >= 45) {
    return '**Classification: C-Tier** - Average combat capability with situational advantages.';
  } else {
    return '**Classification: D-Tier** - Limited direct combat capability; relies on specific survival strategies.';
  }
}

/**
 * Generate a spotlight post for an animal
 * @param {Object} animal - Animal object (optional, will fetch random if not provided)
 * @returns {Promise<Object>} Post content
 */
export async function generateSpotlight(animal = null) {
  // Get animal if not provided
  if (!animal) {
    animal = await api.getInterestingAnimal();
  }
  
  // Stats are at root level of animal object
  const stats = {
    attack: animal.attack,
    defense: animal.defense,
    agility: animal.agility,
    stamina: animal.stamina,
    intelligence: animal.intelligence,
    special: animal.special
  };
  const powerScore = api.calculatePowerScore(animal);
  const url = api.getStatsPageUrl(animal);
  const imageUrl = api.getImageUrl(animal);
  
  // Select random templates
  const titleTemplate = TITLE_TEMPLATES[Math.floor(Math.random() * TITLE_TEMPLATES.length)];
  const bodyTemplate = BODY_TEMPLATES[Math.floor(Math.random() * BODY_TEMPLATES.length)];
  
  // Generate analysis
  const analysis = generateAnalysis(animal);
  const tierNote = getTierNote(powerScore);
  
  // Fill in templates
  const title = titleTemplate.replace(/{animal}/g, animal.name);
  
  const body = bodyTemplate
    .replace(/{animal}/g, animal.name)
    .replace(/{attack}/g, Math.round(stats.attack) || 'N/A')
    .replace(/{defense}/g, Math.round(stats.defense) || 'N/A')
    .replace(/{agility}/g, Math.round(stats.agility) || 'N/A')
    .replace(/{stamina}/g, Math.round(stats.stamina) || 'N/A')
    .replace(/{intelligence}/g, Math.round(stats.intelligence) || 'N/A')
    .replace(/{special}/g, Math.round(stats.special) || 'N/A')
    .replace(/{powerScore}/g, powerScore)
    .replace(/{analysis}/g, analysis)
    .replace(/{tierNote}/g, tierNote)
    .replace(/{url}/g, url);
  
  return {
    type: 'spotlight',
    animal: animal.name,
    title,
    body,
    url,
    imageUrl,
    powerScore,
    stats,
    metadata: {
      generatedAt: new Date().toISOString(),
      animalId: animal._id || animal.id
    }
  };
}

/**
 * Generate spotlight optimized for Reddit
 */
export async function generateRedditSpotlight(animal = null, subreddit = 'animals') {
  const spotlight = await generateSpotlight(animal);
  
  // Add subreddit-specific flair suggestions
  const flairSuggestions = {
    'whowouldwin': 'Animal',
    'natureismetal': 'Animal Fact',
    'animals': null,
    'dataisbeautiful': 'OC'
  };
  
  return {
    ...spotlight,
    subreddit,
    flair: flairSuggestions[subreddit] || null
  };
}

/**
 * Generate spotlight optimized for Discord
 */
export async function generateDiscordSpotlight(animal = null) {
  const spotlight = await generateSpotlight(animal);
  
  // Discord embed format
  return {
    ...spotlight,
    embed: {
      title: spotlight.title,
      description: spotlight.body.substring(0, 2000), // Discord limit
      url: spotlight.url,
      color: 0x4CAF50, // Green color
      thumbnail: { url: spotlight.imageUrl },
      fields: [
        { name: 'Attack', value: `${Math.round(spotlight.stats.attack) || 'N/A'}/100`, inline: true },
        { name: 'Defense', value: `${Math.round(spotlight.stats.defense) || 'N/A'}/100`, inline: true },
        { name: 'Agility', value: `${Math.round(spotlight.stats.agility) || 'N/A'}/100`, inline: true },
        { name: 'Stamina', value: `${Math.round(spotlight.stats.stamina) || 'N/A'}/100`, inline: true },
        { name: 'Intelligence', value: `${Math.round(spotlight.stats.intelligence) || 'N/A'}/100`, inline: true },
        { name: 'Special', value: `${Math.round(spotlight.stats.special) || 'N/A'}/100`, inline: true },
        { name: 'Power Score', value: `**${spotlight.powerScore}/100**`, inline: false }
      ],
      footer: { text: 'Animal Battle Stats Database | animalbattlestats.com' },
      timestamp: new Date().toISOString()
    }
  };
}

export default {
  generateSpotlight,
  generateRedditSpotlight,
  generateDiscordSpotlight
};
