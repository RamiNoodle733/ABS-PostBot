/**
 * Animal Battle Stats API Client
 * Fetches data from animalbattlestats.com public API
 */

import fetch from 'node-fetch';

const BASE_URL = process.env.ABS_BASE_URL || 'https://animalbattlestats.com';

/**
 * Generic API request handler
 * Handles the { success, count, data } response structure
 */
async function apiRequest(endpoint) {
  const url = `${BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }
    
    const json = await response.json();
    
    // API returns { success, count, data } structure
    if (json.success && json.data !== undefined) {
      return json.data;
    }
    
    // Fallback for unexpected format
    return json;
  } catch (error) {
    console.error(`Error fetching ${url}:`, error.message);
    throw error;
  }
}

/**
 * Get all animals
 * @returns {Promise<Array>} Array of all animals
 */
export async function getAllAnimals() {
  return apiRequest('/api/animals');
}

/**
 * Get a single animal by ID
 * @param {string} id - MongoDB ID of the animal
 * @returns {Promise<Object>} Animal object
 */
export async function getAnimalById(id) {
  return apiRequest(`/api/animals/${id}`);
}

/**
 * Get a random animal
 * @returns {Promise<Object>} Random animal object
 */
export async function getRandomAnimal() {
  return apiRequest('/api/random');
}

/**
 * Get power rankings
 * @returns {Promise<Array>} Array of ranked animals with vote counts
 */
export async function getRankings() {
  return apiRequest('/api/rankings');
}

/**
 * Search animals by query
 * @param {string} query - Search term
 * @returns {Promise<Array>} Array of matching animals
 */
export async function searchAnimals(query) {
  return apiRequest(`/api/search?q=${encodeURIComponent(query)}`);
}

/**
 * Get two random animals for a matchup
 * @returns {Promise<{animal1: Object, animal2: Object}>}
 */
export async function getRandomMatchup() {
  const animals = await getAllAnimals();
  
  // Shuffle and pick two different animals
  const shuffled = [...animals].sort(() => 0.5 - Math.random());
  const animal1 = shuffled[0];
  const animal2 = shuffled[1];
  
  return { animal1, animal2 };
}

/**
 * Get top N animals by a specific stat
 * Stats are at root level: attack, defense, agility, stamina, intelligence, special
 * @param {string} stat - Stat name (attack, defense, agility, stamina, intelligence, special)
 * @param {number} limit - Number of animals to return
 * @returns {Promise<Array>}
 */
export async function getTopByStat(stat, limit = 10) {
  const animals = await getAllAnimals();
  
  return animals
    .filter(a => a[stat] !== undefined)
    .sort((a, b) => (b[stat] || 0) - (a[stat] || 0))
    .slice(0, limit);
}

/**
 * Get top animals by overall power score
 * @param {number} limit - Number of animals to return
 * @returns {Promise<Array>}
 */
export async function getTopAnimals(limit = 10) {
  const animals = await getAllAnimals();
  
  return animals
    .map(a => ({ ...a, powerScore: calculatePowerScore(a) }))
    .sort((a, b) => b.powerScore - a.powerScore)
    .slice(0, limit);
}

/**
 * Get a random "interesting" animal (high or unique stats)
 * @returns {Promise<Object>}
 */
export async function getInterestingAnimal() {
  const animals = await getAllAnimals();
  
  // Find animals with at least one exceptional stat (>85)
  const statKeys = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
  const interesting = animals.filter(a => {
    return statKeys.some(stat => a[stat] >= 85);
  });
  
  if (interesting.length === 0) {
    // Fallback to any random animal
    return animals[Math.floor(Math.random() * animals.length)];
  }
  
  return interesting[Math.floor(Math.random() * interesting.length)];
}

/**
 * Calculate overall power score for an animal
 * Stats are at root level of animal object
 * @param {Object} animal - Animal object with stats
 * @returns {number} Power score
 */
export function calculatePowerScore(animal) {
  const { attack = 0, defense = 0, agility = 0, stamina = 0, intelligence = 0, special = 0 } = animal;
  
  // Weighted average (attack and special weighted higher for "battle" context)
  return Math.round(
    (attack * 1.2 + defense * 1.0 + agility * 1.0 + stamina * 0.9 + intelligence * 0.9 + special * 1.0) / 6
  );
}

/**
 * Get the animal's stats page URL
 * @param {Object} animal - Animal object
 * @returns {string} URL to stats page
 */
export function getStatsPageUrl(animal) {
  // Image path contains the slug: /images/animals/african-lion.png
  const slug = animal.image 
    ? animal.image.replace('/images/animals/', '').replace('.png', '')
    : animal.name.toLowerCase().replace(/\s+/g, '-');
  return `${BASE_URL}/stats/${slug}`;
}

/**
 * Get the animal's image URL
 * @param {Object} animal - Animal object
 * @returns {string} URL to image
 */
export function getImageUrl(animal) {
  // API returns image path like /images/animals/african-lion.png
  if (animal.image) {
    return `${BASE_URL}${animal.image}`;
  }
  const slug = animal.name.toLowerCase().replace(/\s+/g, '-');
  return `${BASE_URL}/images/animals/${slug}.png`;
}

/**
 * Get the slug for an animal
 * @param {Object} animal - Animal object
 * @returns {string} URL-safe slug
 */
export function getAnimalSlug(animal) {
  if (animal.image) {
    return animal.image.replace('/images/animals/', '').replace('.png', '');
  }
  return animal.name.toLowerCase().replace(/\s+/g, '-');
}

/**
 * Get compare page URL for two animals
 * @param {Object} animal1 
 * @param {Object} animal2 
 * @returns {string}
 */
export function getCompareUrl(animal1, animal2) {
  const slug1 = getAnimalSlug(animal1);
  const slug2 = getAnimalSlug(animal2);
  return `${BASE_URL}/compare?a=${slug1}&b=${slug2}`;
}

export default {
  getAllAnimals,
  getAnimalById,
  getRandomAnimal,
  getRankings,
  searchAnimals,
  getRandomMatchup,
  getTopByStat,
  getTopAnimals,
  getInterestingAnimal,
  calculatePowerScore,
  getStatsPageUrl,
  getImageUrl,
  getAnimalSlug,
  getCompareUrl
};
