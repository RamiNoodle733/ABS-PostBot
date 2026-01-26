/**
 * Fun Facts Content Generator
 * Creates interesting statistical comparisons and surprising facts
 */

import api from '../utils/api.js';

// Fact title templates
const TITLE_TEMPLATES = [
  '{animal} Statistical Analysis: {fact_hook}',
  'Animal Data Point: {animal} {fact_hook}',
  'Statistical Insight: {animal} Combat Metrics',
  '{animal} ranks {ranking} in {category} - Database Analysis',
  'Comparative Analysis: {animal} vs Database Average'
];

// Fact body templates
const BODY_TEMPLATES = [
  `According to the Animal Battle Stats database analysis:

**{mainFact}**

{supportingFacts}

{comparison}

Full statistical profile: {url}

Source: Animal Battle Stats Database - animalbattlestats.com`,

  `Statistical analysis from the Animal Battle Stats predator database reveals:

{mainFact}

**Supporting Data:**
{supportingFacts}

{comparison}

Explore the complete database: {url}

Reference: animalbattlestats.com`
];

/**
 * Calculate percentile rank of an animal's stat
 * Stats are at root level of animal object
 */
async function getPercentileRank(animal, stat) {
  const allAnimals = await api.getAllAnimals();
  const statValue = animal[stat] || 0;
  
  const count = allAnimals.filter(a => (a[stat] || 0) < statValue).length;
  const percentile = Math.round((count / allAnimals.length) * 100);
  
  return percentile;
}

/**
 * Get database averages for stats
 * Stats are at root level: animal.attack, animal.defense, etc.
 */
async function getDatabaseAverages() {
  const allAnimals = await api.getAllAnimals();
  const stats = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
  const averages = {};
  
  for (const stat of stats) {
    const values = allAnimals.map(a => a[stat] || 0).filter(v => v > 0);
    averages[stat] = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  }
  
  return averages;
}

/**
 * Generate fact types based on animal stats
 * Stats are at root level of animal object
 */
async function generateFactsForAnimal(animal) {
  const facts = [];
  const statKeys = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
  const stats = {};
  for (const key of statKeys) {
    if (animal[key] !== undefined) stats[key] = animal[key];
  }
  const averages = await getDatabaseAverages();
  
  // Check for exceptional stats
  for (const [stat, value] of Object.entries(stats)) {
    if (value >= 90) {
      const percentile = await getPercentileRank(animal, stat);
      facts.push({
        type: 'exceptional',
        fact: `The ${animal.name} has a ${stat} rating of ${Math.round(value)}/100, placing it in the top ${100 - percentile}% of all catalogued species.`,
        hook: `Top ${100 - percentile}% ${stat}`
      });
    }
  }
  
  // Above average comparisons
  const aboveAverageStats = Object.entries(stats).filter(([stat, value]) => value > averages[stat] + 15);
  if (aboveAverageStats.length >= 3) {
    facts.push({
      type: 'versatile',
      fact: `The ${animal.name} exceeds database averages in ${aboveAverageStats.length} out of 6 combat categories, indicating a well-rounded combatant.`,
      hook: 'Multi-category performer'
    });
  }
  
  // Power score comparison
  const powerScore = api.calculatePowerScore(animal);
  const allAnimals = await api.getAllAnimals();
  const allPowerScores = allAnimals.map(a => api.calculatePowerScore(a)).sort((a, b) => b - a);
  const powerRank = allPowerScores.indexOf(powerScore) + 1;
  
  if (powerRank <= 10) {
    facts.push({
      type: 'top-ranked',
      fact: `With a composite power score of ${powerScore}/100, the ${animal.name} ranks #${powerRank} among ${allAnimals.length}+ species in the database.`,
      hook: `Ranked #${powerRank} overall`
    });
  }
  
  // Contrast fact (high in one, low in another)
  const sortedStats = Object.entries(stats).sort((a, b) => b[1] - a[1]);
  if (sortedStats.length >= 2) {
    const [highest, highVal] = sortedStats[0];
    const [lowest, lowVal] = sortedStats[sortedStats.length - 1];
    
    if (highVal - lowVal >= 40) {
      facts.push({
        type: 'contrast',
        fact: `The ${animal.name} demonstrates significant statistical variance: ${highest} (${Math.round(highVal)}/100) contrasts sharply with ${lowest} (${Math.round(lowVal)}/100), suggesting a specialized combat profile.`,
        hook: 'Specialist build'
      });
    }
  }
  
  return facts;
}

/**
 * Generate supporting facts
 * Stats are at root level of animal object
 */
function generateSupportingFacts(animal, averages) {
  const facts = [];
  const statKeys = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
  
  for (const stat of statKeys) {
    const value = animal[stat];
    if (value === undefined) continue;
    
    const diff = value - (averages[stat] || 0);
    if (Math.abs(diff) >= 10) {
      const direction = diff > 0 ? 'above' : 'below';
      facts.push(`- ${stat.charAt(0).toUpperCase() + stat.slice(1)}: ${Math.round(value)}/100 (${Math.abs(Math.round(diff))} points ${direction} database average)`);
    }
  }
  
  return facts.slice(0, 4).join('\n');
}

/**
 * Generate comparison text
 */
async function generateComparison(animal) {
  const allAnimals = await api.getAllAnimals();
  const powerScore = api.calculatePowerScore(animal);
  
  // Find similar animals
  const similar = allAnimals
    .filter(a => a.name !== animal.name)
    .map(a => ({ ...a, powerScore: api.calculatePowerScore(a) }))
    .filter(a => Math.abs(a.powerScore - powerScore) <= 5)
    .slice(0, 3);
  
  if (similar.length > 0) {
    const names = similar.map(a => a.name).join(', ');
    return `**Comparable Species:** ${names} (similar power ratings)`;
  }
  
  return '';
}

/**
 * Generate a fun fact post
 * @param {Object} animal - Optional specific animal
 * @returns {Promise<Object>}
 */
export async function generateFunFact(animal = null) {
  // Get an interesting animal if not provided
  if (!animal) {
    animal = await api.getInterestingAnimal();
  }
  
  const facts = await generateFactsForAnimal(animal);
  const averages = await getDatabaseAverages();
  
  // Pick a random fact
  const selectedFact = facts.length > 0 
    ? facts[Math.floor(Math.random() * facts.length)]
    : { fact: `The ${animal.name} presents a unique statistical profile in the Animal Battle Stats database.`, hook: 'Statistical profile' };
  
  const titleTemplate = TITLE_TEMPLATES[Math.floor(Math.random() * TITLE_TEMPLATES.length)];
  const bodyTemplate = BODY_TEMPLATES[Math.floor(Math.random() * BODY_TEMPLATES.length)];
  
  const title = titleTemplate
    .replace(/{animal}/g, animal.name)
    .replace(/{fact_hook}/g, selectedFact.hook)
    .replace(/{ranking}/g, '#' + (facts.find(f => f.type === 'top-ranked')?.fact.match(/#(\d+)/)?.[1] || '?'))
    .replace(/{category}/g, 'power score');
  
  const body = bodyTemplate
    .replace(/{mainFact}/g, selectedFact.fact)
    .replace(/{supportingFacts}/g, generateSupportingFacts(animal, averages))
    .replace(/{comparison}/g, await generateComparison(animal))
    .replace(/{url}/g, api.getStatsPageUrl(animal));
  
  return {
    type: 'funfact',
    animal: animal.name,
    title,
    body,
    url: api.getStatsPageUrl(animal),
    imageUrl: api.getImageUrl(animal),
    factType: selectedFact.type,
    metadata: {
      generatedAt: new Date().toISOString(),
      animalId: animal._id || animal.id
    }
  };
}

/**
 * Generate multiple fun facts
 * @param {number} count 
 * @returns {Promise<Array>}
 */
export async function generateMultipleFacts(count = 5) {
  const allAnimals = await api.getAllAnimals();
  const shuffled = allAnimals.sort(() => 0.5 - Math.random()).slice(0, count);
  
  const facts = [];
  for (const animal of shuffled) {
    facts.push(await generateFunFact(animal));
  }
  
  return facts;
}

/**
 * Generate fun fact for Discord
 */
export async function generateDiscordFunFact(animal = null) {
  const fact = await generateFunFact(animal);
  
  return {
    ...fact,
    embed: {
      title: fact.title,
      description: fact.body.substring(0, 2000),
      url: fact.url,
      color: 0x9C27B0, // Purple
      thumbnail: { url: fact.imageUrl },
      footer: { text: 'Animal Battle Stats | animalbattlestats.com' },
      timestamp: new Date().toISOString()
    }
  };
}

export default {
  generateFunFact,
  generateMultipleFacts,
  generateDiscordFunFact
};
