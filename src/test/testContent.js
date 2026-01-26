/**
 * Test Content Generation
 * Previews generated content without posting
 */

import 'dotenv/config';
import { generateSpotlight } from '../content/animalSpotlight.js';
import { generateMatchup } from '../content/matchups.js';
import { generateRankings, generateStatRankings } from '../content/rankings.js';
import { generateFunFact } from '../content/funFacts.js';

async function testContent() {
  console.log('========================================');
  console.log('  Testing Content Generation');
  console.log('========================================\n');
  
  // Test 1: Spotlight
  console.log('1. ANIMAL SPOTLIGHT');
  console.log('-------------------\n');
  try {
    const spotlight = await generateSpotlight();
    console.log(`Animal: ${spotlight.animal}`);
    console.log(`Power Score: ${spotlight.powerScore}/100`);
    console.log(`\nTitle:\n${spotlight.title}`);
    console.log(`\nBody:\n${spotlight.body.substring(0, 800)}...`);
    console.log(`\nURL: ${spotlight.url}`);
    console.log(`Image: ${spotlight.imageUrl}\n`);
  } catch (error) {
    console.log(`Error: ${error.message}\n`);
  }
  
  // Test 2: Matchup
  console.log('\n2. VS MATCHUP');
  console.log('-------------\n');
  try {
    const matchup = await generateMatchup();
    console.log(`Matchup: ${matchup.animals.join(' vs ')}`);
    console.log(`Power Scores: ${JSON.stringify(matchup.powerScores)}`);
    console.log(`\nTitle:\n${matchup.title}`);
    console.log(`\nBody:\n${matchup.body.substring(0, 800)}...`);
    console.log(`\nCompare URL: ${matchup.compareUrl}\n`);
  } catch (error) {
    console.log(`Error: ${error.message}\n`);
  }
  
  // Test 3: Rankings
  console.log('\n3. POWER RANKINGS');
  console.log('-----------------\n');
  try {
    const rankings = await generateRankings(10);
    console.log(`\nTitle:\n${rankings.title}`);
    console.log(`\nTop 10:`);
    rankings.topAnimals.forEach((a, i) => {
      console.log(`  ${i + 1}. ${a.name} (${a.powerScore}/100)`);
    });
    console.log(`\nBody preview:\n${rankings.body.substring(0, 500)}...`);
  } catch (error) {
    console.log(`Error: ${error.message}\n`);
  }
  
  // Test 4: Stat Rankings
  console.log('\n4. STAT RANKINGS (Attack)');
  console.log('-------------------------\n');
  try {
    const statRankings = await generateStatRankings('attack', 5);
    console.log(`Title:\n${statRankings.title}`);
    console.log(`\nTop 5 Attackers:`);
    statRankings.topAnimals.forEach((a, i) => {
      console.log(`  ${i + 1}. ${a.name} (Attack: ${a.attack}, Power: ${a.powerScore})`);
    });
  } catch (error) {
    console.log(`Error: ${error.message}\n`);
  }
  
  // Test 5: Fun Fact
  console.log('\n5. FUN FACT');
  console.log('-----------\n');
  try {
    const fact = await generateFunFact();
    console.log(`Animal: ${fact.animal}`);
    console.log(`Fact Type: ${fact.factType}`);
    console.log(`\nTitle:\n${fact.title}`);
    console.log(`\nBody:\n${fact.body.substring(0, 600)}...`);
  } catch (error) {
    console.log(`Error: ${error.message}\n`);
  }
  
  console.log('\n========================================');
  console.log('  Content Test Complete');
  console.log('========================================');
}

testContent().catch(console.error);
