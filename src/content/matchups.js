/**
 * VS Matchup Content Generator
 * Creates "who would win" style comparison posts
 */

import api from '../utils/api.js';

// Professional matchup title templates
const TITLE_TEMPLATES = [
  '{animal1} vs {animal2}: Statistical Combat Analysis',
  'Head-to-Head Comparison: {animal1} vs {animal2}',
  '{animal1} vs {animal2} - Who Would Win? Data-Driven Analysis',
  'Battle Analysis: {animal1} versus {animal2}',
  'Statistical Breakdown: {animal1} vs {animal2} Matchup',
  '{animal1} vs {animal2}: Comprehensive Combat Statistics',
  'Predator Matchup Analysis: {animal1} vs {animal2}',
  'Who Wins? {animal1} vs {animal2} - Complete Statistical Comparison'
];

// Matchup body templates
const BODY_TEMPLATES = [
  `A statistical comparison of {animal1} and {animal2} based on the Animal Battle Stats database.

## Head-to-Head Statistics

| Attribute | {animal1} | {animal2} | Advantage |
|-----------|-----------|-----------|-----------|
| Attack | {a1_attack}/100 | {a2_attack}/100 | {attack_winner} |
| Defense | {a1_defense}/100 | {a2_defense}/100 | {defense_winner} |
| Agility | {a1_agility}/100 | {a2_agility}/100 | {agility_winner} |
| Stamina | {a1_stamina}/100 | {a2_stamina}/100 | {stamina_winner} |
| Intelligence | {a1_intelligence}/100 | {a2_intelligence}/100 | {intelligence_winner} |
| Special | {a1_special}/100 | {a2_special}/100 | {special_winner} |

## Power Scores
- **{animal1}:** {a1_power}/100
- **{animal2}:** {a2_power}/100

## Statistical Analysis

{analysis}

## Statistical Verdict

{verdict}

---

Interactive comparison tool: {compareUrl}

Individual profiles:
- {animal1}: {a1_url}
- {animal2}: {a2_url}

Source: Animal Battle Stats Database - animalbattlestats.com`,

  `Data-driven analysis comparing the combat capabilities of {animal1} and {animal2}.

**{animal1} Statistics:**
- Attack: {a1_attack} | Defense: {a1_defense} | Agility: {a1_agility}
- Stamina: {a1_stamina} | Intelligence: {a1_intelligence} | Special: {a1_special}
- **Power Score: {a1_power}/100**

**{animal2} Statistics:**
- Attack: {a2_attack} | Defense: {a2_defense} | Agility: {a2_agility}
- Stamina: {a2_stamina} | Intelligence: {a2_intelligence} | Special: {a2_special}
- **Power Score: {a2_power}/100**

**Category Breakdown:**
- Offensive Edge: {attack_winner}
- Defensive Edge: {defense_winner}
- Speed Advantage: {agility_winner}
- Endurance: {stamina_winner}
- Tactical: {intelligence_winner}
- Special Factor: {special_winner}

{analysis}

{verdict}

Full comparison: {compareUrl}

Data: animalbattlestats.com`
];

/**
 * Determine advantage in a stat category
 */
function getAdvantage(val1, val2, name1, name2) {
  const diff = Math.abs(val1 - val2);
  
  if (diff <= 5) {
    return 'Even';
  } else if (val1 > val2) {
    return diff >= 15 ? `${name1} (significant)` : name1;
  } else {
    return diff >= 15 ? `${name2} (significant)` : name2;
  }
}

/**
 * Generate detailed analysis
 */
function generateAnalysis(animal1, animal2, stats1, stats2, power1, power2) {
  const analyses = [];
  
  const powerDiff = Math.abs(power1 - power2);
  
  // Overall power comparison
  if (powerDiff >= 15) {
    const stronger = power1 > power2 ? animal1.name : animal2.name;
    const weaker = power1 > power2 ? animal2.name : animal1.name;
    analyses.push(`The ${stronger} holds a substantial statistical advantage with a power differential of ${powerDiff} points over the ${weaker}.`);
  } else if (powerDiff <= 5) {
    analyses.push(`This matchup is statistically very close, with only ${powerDiff} points separating these competitors.`);
  }
  
  // Attack comparison
  const attackDiff = (stats1.attack || 0) - (stats2.attack || 0);
  if (Math.abs(attackDiff) >= 15) {
    const attacker = attackDiff > 0 ? animal1.name : animal2.name;
    analyses.push(`The ${attacker} demonstrates superior offensive capability, providing a significant advantage in direct confrontation.`);
  }
  
  // Speed vs Power dynamic
  if ((stats1.agility || 0) > (stats2.agility || 0) + 10 && (stats2.attack || 0) > (stats1.attack || 0) + 10) {
    analyses.push(`This matchup presents a classic speed versus power dynamic. The ${animal1.name}'s agility advantage may offset the ${animal2.name}'s raw attack power.`);
  } else if ((stats2.agility || 0) > (stats1.agility || 0) + 10 && (stats1.attack || 0) > (stats2.attack || 0) + 10) {
    analyses.push(`This matchup presents a classic speed versus power dynamic. The ${animal2.name}'s agility advantage may offset the ${animal1.name}'s raw attack power.`);
  }
  
  // Intelligence factor
  const intDiff = Math.abs((stats1.intelligence || 0) - (stats2.intelligence || 0));
  if (intDiff >= 20) {
    const smarter = (stats1.intelligence || 0) > (stats2.intelligence || 0) ? animal1.name : animal2.name;
    analyses.push(`The ${smarter}'s significantly higher intelligence rating suggests more sophisticated combat tactics and adaptability.`);
  }
  
  // Special abilities
  const specialDiff = Math.abs((stats1.special || 0) - (stats2.special || 0));
  if (specialDiff >= 20) {
    const specialist = (stats1.special || 0) > (stats2.special || 0) ? animal1.name : animal2.name;
    analyses.push(`The ${specialist} possesses unique special abilities that could prove decisive in this matchup.`);
  }
  
  if (analyses.length === 0) {
    analyses.push('Both species present comparable combat profiles, making this an unpredictable matchup with multiple potential outcomes.');
  }
  
  return analyses.join(' ');
}

/**
 * Generate verdict based on stats
 */
function generateVerdict(animal1, animal2, power1, power2) {
  const diff = power1 - power2;
  
  if (Math.abs(diff) <= 3) {
    return `**Verdict: Statistical Draw** - The data indicates no clear favorite in this matchup. Environmental factors and circumstances would likely determine the outcome.`;
  } else if (Math.abs(diff) <= 10) {
    const favored = diff > 0 ? animal1.name : animal2.name;
    return `**Verdict: Slight Edge to ${favored}** - Statistical analysis suggests a marginal advantage, though this remains a competitive matchup.`;
  } else if (Math.abs(diff) <= 20) {
    const favored = diff > 0 ? animal1.name : animal2.name;
    return `**Verdict: ${favored} Favored** - The statistical profile indicates ${favored} as the likely victor in most encounter scenarios.`;
  } else {
    const favored = diff > 0 ? animal1.name : animal2.name;
    return `**Verdict: ${favored} Dominates** - Significant statistical superiority suggests ${favored} would prevail in the majority of simulated encounters.`;
  }
}

/**
 * Generate a matchup post
 * @param {Object} animal1 - First animal (optional)
 * @param {Object} animal2 - Second animal (optional)
 * @returns {Promise<Object>} Post content
 */
export async function generateMatchup(animal1 = null, animal2 = null) {
  // Get animals if not provided
  if (!animal1 || !animal2) {
    const matchup = await api.getRandomMatchup();
    animal1 = animal1 || matchup.animal1;
    animal2 = animal2 || matchup.animal2;
  }
  
  // Stats are at root level of animal objects
  const stats1 = {
    attack: animal1.attack,
    defense: animal1.defense,
    agility: animal1.agility,
    stamina: animal1.stamina,
    intelligence: animal1.intelligence,
    special: animal1.special
  };
  const stats2 = {
    attack: animal2.attack,
    defense: animal2.defense,
    agility: animal2.agility,
    stamina: animal2.stamina,
    intelligence: animal2.intelligence,
    special: animal2.special
  };
  const power1 = api.calculatePowerScore(animal1);
  const power2 = api.calculatePowerScore(animal2);
  
  // Select templates
  const titleTemplate = TITLE_TEMPLATES[Math.floor(Math.random() * TITLE_TEMPLATES.length)];
  const bodyTemplate = BODY_TEMPLATES[Math.floor(Math.random() * BODY_TEMPLATES.length)];
  
  // Generate analysis and verdict
  const analysis = generateAnalysis(animal1, animal2, stats1, stats2, power1, power2);
  const verdict = generateVerdict(animal1, animal2, power1, power2);
  
  // Fill templates
  const title = titleTemplate
    .replace(/{animal1}/g, animal1.name)
    .replace(/{animal2}/g, animal2.name);
  
  const body = bodyTemplate
    .replace(/{animal1}/g, animal1.name)
    .replace(/{animal2}/g, animal2.name)
    .replace(/{a1_attack}/g, Math.round(stats1.attack) || 'N/A')
    .replace(/{a1_defense}/g, Math.round(stats1.defense) || 'N/A')
    .replace(/{a1_agility}/g, Math.round(stats1.agility) || 'N/A')
    .replace(/{a1_stamina}/g, Math.round(stats1.stamina) || 'N/A')
    .replace(/{a1_intelligence}/g, Math.round(stats1.intelligence) || 'N/A')
    .replace(/{a1_special}/g, Math.round(stats1.special) || 'N/A')
    .replace(/{a1_power}/g, power1)
    .replace(/{a2_attack}/g, Math.round(stats2.attack) || 'N/A')
    .replace(/{a2_defense}/g, Math.round(stats2.defense) || 'N/A')
    .replace(/{a2_agility}/g, Math.round(stats2.agility) || 'N/A')
    .replace(/{a2_stamina}/g, Math.round(stats2.stamina) || 'N/A')
    .replace(/{a2_intelligence}/g, Math.round(stats2.intelligence) || 'N/A')
    .replace(/{a2_special}/g, Math.round(stats2.special) || 'N/A')
    .replace(/{a2_power}/g, power2)
    .replace(/{attack_winner}/g, getAdvantage(stats1.attack, stats2.attack, animal1.name, animal2.name))
    .replace(/{defense_winner}/g, getAdvantage(stats1.defense, stats2.defense, animal1.name, animal2.name))
    .replace(/{agility_winner}/g, getAdvantage(stats1.agility, stats2.agility, animal1.name, animal2.name))
    .replace(/{stamina_winner}/g, getAdvantage(stats1.stamina, stats2.stamina, animal1.name, animal2.name))
    .replace(/{intelligence_winner}/g, getAdvantage(stats1.intelligence, stats2.intelligence, animal1.name, animal2.name))
    .replace(/{special_winner}/g, getAdvantage(stats1.special, stats2.special, animal1.name, animal2.name))
    .replace(/{analysis}/g, analysis)
    .replace(/{verdict}/g, verdict)
    .replace(/{compareUrl}/g, api.getCompareUrl(animal1, animal2))
    .replace(/{a1_url}/g, api.getStatsPageUrl(animal1))
    .replace(/{a2_url}/g, api.getStatsPageUrl(animal2));
  
  return {
    type: 'matchup',
    animals: [animal1.name, animal2.name],
    title,
    body,
    compareUrl: api.getCompareUrl(animal1, animal2),
    imageUrls: [api.getImageUrl(animal1), api.getImageUrl(animal2)],
    powerScores: { [animal1.name]: power1, [animal2.name]: power2 },
    metadata: {
      generatedAt: new Date().toISOString(),
      animal1Id: animal1._id || animal1.id,
      animal2Id: animal2._id || animal2.id
    }
  };
}

/**
 * Generate matchup for Reddit's r/whowouldwin format
 */
export async function generateWhoWouldWinPost(animal1 = null, animal2 = null) {
  const matchup = await generateMatchup(animal1, animal2);
  
  // r/whowouldwin has specific formatting preferences
  return {
    ...matchup,
    subreddit: 'whowouldwin',
    title: `${matchup.animals[0]} vs ${matchup.animals[1]} - Statistical Analysis`,
    flair: 'Battle'
  };
}

/**
 * Generate matchup for Discord
 */
export async function generateDiscordMatchup(animal1 = null, animal2 = null) {
  const matchup = await generateMatchup(animal1, animal2);
  
  return {
    ...matchup,
    embed: {
      title: matchup.title,
      description: matchup.body.substring(0, 2000),
      url: matchup.compareUrl,
      color: 0xFF5722, // Orange for battle
      footer: { text: 'Animal Battle Stats | animalbattlestats.com' },
      timestamp: new Date().toISOString()
    }
  };
}

export default {
  generateMatchup,
  generateWhoWouldWinPost,
  generateDiscordMatchup
};
