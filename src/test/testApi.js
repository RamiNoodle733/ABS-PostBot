/**
 * Test API Connection
 * Verifies we can fetch data from animalbattlestats.com
 */

import 'dotenv/config';
import api from '../utils/api.js';

async function testApi() {
  console.log('========================================');
  console.log('  Testing Animal Battle Stats API');
  console.log('========================================\n');
  
  // Test 1: Get all animals
  console.log('1. Fetching all animals...');
  try {
    const animals = await api.getAllAnimals();
    console.log(`   ✓ Found ${animals.length} animals\n`);
    
    // Show sample
    if (animals.length > 0) {
      const sample = animals[0];
      console.log('   Sample animal:');
      console.log(`   - Name: ${sample.name}`);
      console.log(`   - ID: ${sample._id || sample.id}`);
      console.log(`   - Attack: ${sample.attack}, Defense: ${sample.defense}`);
      console.log(`   - Image: ${sample.image}\n`);
    }
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 2: Get random animal
  console.log('2. Fetching random animal...');
  try {
    const animal = await api.getRandomAnimal();
    console.log(`   ✓ Got: ${animal.name}`);
    console.log(`   - Power Score: ${api.calculatePowerScore(animal)}/100`);
    console.log(`   - Stats URL: ${api.getStatsPageUrl(animal)}`);
    console.log(`   - Image URL: ${api.getImageUrl(animal)}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 3: Get rankings
  console.log('3. Fetching power rankings...');
  try {
    const rankings = await api.getRankings();
    console.log(`   ✓ Got ${rankings.length} ranked animals`);
    if (rankings.length > 0) {
      console.log(`   Top 5:`);
      rankings.slice(0, 5).forEach((entry, i) => {
        // Rankings have { animal: {...}, upvotes, rank, ... } structure
        const name = entry.animal?.name || entry.name;
        const rank = entry.rank || i + 1;
        console.log(`   ${rank}. ${name} (Power Score: ${entry.powerScore || 'N/A'})`);
      });
    }
    console.log('');
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 4: Search
  console.log('4. Testing search (query: "lion")...');
  try {
    const results = await api.searchAnimals('lion');
    console.log(`   ✓ Found ${results.length} results`);
    results.slice(0, 3).forEach(animal => {
      console.log(`   - ${animal.name}`);
    });
    console.log('');
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 5: Get random matchup
  console.log('5. Getting random matchup...');
  try {
    const { animal1, animal2 } = await api.getRandomMatchup();
    console.log(`   ✓ ${animal1.name} vs ${animal2.name}`);
    console.log(`   - Compare URL: ${api.getCompareUrl(animal1, animal2)}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 6: Get top by stat
  console.log('6. Getting top 5 by attack...');
  try {
    const topAttackers = await api.getTopByStat('attack', 5);
    console.log(`   ✓ Top attackers:`);
    topAttackers.forEach((animal, i) => {
      console.log(`   ${i + 1}. ${animal.name} (Attack: ${animal.attack})`);
    });
    console.log('');
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 7: Get interesting animal
  console.log('7. Getting interesting animal (high stats)...');
  try {
    const interesting = await api.getInterestingAnimal();
    console.log(`   ✓ ${interesting.name}`);
    console.log(`   - Attack: ${interesting.attack}, Defense: ${interesting.defense}`);
    console.log(`   - Agility: ${interesting.agility}, Special: ${interesting.special}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  console.log('========================================');
  console.log('  API Test Complete');
  console.log('========================================');
}

testApi().catch(console.error);
