/**
 * Rankings Content Generator
 * Creates power rankings and leaderboard posts
 */

import api from '../utils/api.js';

// Rankings title templates
const TITLE_TEMPLATES = [
  'Power Rankings: Top {count} Most Powerful Animals - Statistical Analysis',
  'Animal Power Rankings Update - Top {count} Apex Predators',
  'Official Power Rankings: {count} Strongest Animals in the Database',
  'Weekly Power Rankings - Top {count} Combat-Rated Animals',
  'Animal Battle Stats Power Leaderboard - Top {count}',
  'Apex Predator Rankings: Statistical Analysis of Top {count} Animals'
];

// Body templates
const BODY_TEMPLATES = [
  `The latest power rankings from the Animal Battle Stats database, calculated using composite scoring across attack, defense, agility, stamina, intelligence, and special attributes.

## Top {count} Power Rankings

{rankingsList}

## Methodology

Power scores are calculated using a weighted composite of six combat attributes:
- Attack (20% weight)
- Defense (17%)
- Agility (17%)
- Stamina (15%)
- Intelligence (15%)
- Special (16%)

Rankings are updated based on community voting and statistical analysis.

{changes}

---

Full rankings and methodology: https://animalbattlestats.com/rankings

Compare any two animals: https://animalbattlestats.com/compare

Source: Animal Battle Stats Database`,

  `Updated power rankings based on the Animal Battle Stats statistical database.

{rankingsList}

**Scoring Methodology:** Composite power scores derived from documented combat attributes across multiple categories including offensive capability, defensive resilience, mobility, endurance, tactical intelligence, and unique abilities.

{changes}

View complete rankings: https://animalbattlestats.com/rankings

Data: animalbattlestats.com`
];

/**
 * Format rankings list
 * Stats are at root level of animal objects
 */
function formatRankingsList(animals, format = 'reddit') {
  if (format === 'reddit') {
    let list = '| Rank | Animal | Power Score | Top Stat |\n';
    list += '|------|--------|-------------|----------|\n';
    
    animals.forEach((animal, index) => {
      const power = animal.powerScore || api.calculatePowerScore(animal);
      const stats = {
        attack: animal.attack,
        defense: animal.defense,
        agility: animal.agility,
        stamina: animal.stamina,
        intelligence: animal.intelligence,
        special: animal.special
      };
      const validStats = Object.entries(stats).filter(([k, v]) => v !== undefined);
      const topStat = validStats.length > 0 
        ? validStats.reduce((a, b) => (a[1] || 0) > (b[1] || 0) ? a : b)
        : ['N/A', 0];
      list += `| ${index + 1} | ${animal.name} | ${power}/100 | ${topStat[0]}: ${Math.round(topStat[1])} |\n`;
    });
    
    return list;
  } else if (format === 'discord') {
    return animals.map((animal, index) => {
      const power = animal.powerScore || api.calculatePowerScore(animal);
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
      return `${medal} **${animal.name}** - Power Score: ${power}/100`;
    }).join('\n');
  }
  
  return animals.map((animal, index) => {
    const power = animal.powerScore || api.calculatePowerScore(animal);
    return `${index + 1}. ${animal.name} (${power}/100)`;
  }).join('\n');
}

/**
 * Generate changes/movers section (placeholder - would need historical data)
 */
function generateChangesSection() {
  // In a real implementation, this would compare with previous rankings
  const changes = [
    '**Notable observations from this ranking period:**',
    '- Rankings reflect current statistical profiles in the database',
    '- Power scores are recalculated with each database update',
    '- Community voting influences tie-breakers between similar scores'
  ];
  
  return changes.join('\n');
}

/**
 * Generate rankings post
 * @param {number} count - Number of animals to include
 * @returns {Promise<Object>}
 */
export async function generateRankings(count = 10) {
  // Get all animals and sort by power score
  const allAnimals = await api.getAllAnimals();
  
  const rankedAnimals = allAnimals
    .map(animal => ({
      ...animal,
      powerScore: api.calculatePowerScore(animal)
    }))
    .sort((a, b) => b.powerScore - a.powerScore)
    .slice(0, count);
  
  // Select templates
  const titleTemplate = TITLE_TEMPLATES[Math.floor(Math.random() * TITLE_TEMPLATES.length)];
  const bodyTemplate = BODY_TEMPLATES[Math.floor(Math.random() * BODY_TEMPLATES.length)];
  
  const title = titleTemplate.replace(/{count}/g, count);
  const body = bodyTemplate
    .replace(/{count}/g, count)
    .replace(/{rankingsList}/g, formatRankingsList(rankedAnimals, 'reddit'))
    .replace(/{changes}/g, generateChangesSection());
  
  return {
    type: 'rankings',
    title,
    body,
    count,
    topAnimals: rankedAnimals.map(a => ({ name: a.name, powerScore: a.powerScore })),
    url: 'https://animalbattlestats.com/rankings',
    metadata: {
      generatedAt: new Date().toISOString()
    }
  };
}

/**
 * Generate rankings for specific stat
 * Stats are at root level: animal.attack, animal.defense, etc.
 * @param {string} stat - Stat name
 * @param {number} count - Number of animals
 */
export async function generateStatRankings(stat, count = 10) {
  const statNames = {
    attack: 'Attack Power',
    defense: 'Defensive Capability',
    agility: 'Speed and Agility',
    stamina: 'Stamina and Endurance',
    intelligence: 'Intelligence',
    special: 'Special Abilities'
  };
  
  const topAnimals = await api.getTopByStat(stat, count);
  
  const title = `Top ${count} Animals by ${statNames[stat] || stat} - Statistical Rankings`;
  
  let body = `Rankings of the top ${count} animals by ${statNames[stat] || stat} from the Animal Battle Stats database.\n\n`;
  body += `| Rank | Animal | ${statNames[stat] || stat} | Overall Power |\n`;
  body += '|------|--------|-------------|---------------|\n';
  
  topAnimals.forEach((animal, index) => {
    const statValue = animal[stat] !== undefined ? Math.round(animal[stat]) : 'N/A';
    const power = api.calculatePowerScore(animal);
    body += `| ${index + 1} | ${animal.name} | ${statValue}/100 | ${power}/100 |\n`;
  });
  
  body += `\n\nFull rankings: https://animalbattlestats.com/rankings\n`;
  body += `Source: Animal Battle Stats Database`;
  
  return {
    type: 'stat-rankings',
    stat,
    title,
    body,
    topAnimals: topAnimals.map(a => ({
      name: a.name,
      [stat]: a[stat],
      powerScore: api.calculatePowerScore(a)
    })),
    url: 'https://animalbattlestats.com/rankings',
    metadata: {
      generatedAt: new Date().toISOString()
    }
  };
}

/**
 * Generate rankings for Discord
 */
export async function generateDiscordRankings(count = 10) {
  const rankings = await generateRankings(count);
  
  const allAnimals = await api.getAllAnimals();
  const rankedAnimals = allAnimals
    .map(animal => ({
      ...animal,
      powerScore: api.calculatePowerScore(animal)
    }))
    .sort((a, b) => b.powerScore - a.powerScore)
    .slice(0, count);
  
  return {
    ...rankings,
    embed: {
      title: rankings.title,
      description: formatRankingsList(rankedAnimals, 'discord'),
      url: rankings.url,
      color: 0xFFD700, // Gold color
      footer: { text: 'Animal Battle Stats | animalbattlestats.com' },
      timestamp: new Date().toISOString()
    }
  };
}

export default {
  generateRankings,
  generateStatRankings,
  generateDiscordRankings
};
