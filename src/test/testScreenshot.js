/**
 * Test Screenshot Capability
 * Tests Puppeteer screenshot functionality
 */

import 'dotenv/config';
import screenshot from '../utils/screenshot.js';
import api from '../utils/api.js';

async function testScreenshot() {
  console.log('========================================');
  console.log('  Testing Screenshot Capability');
  console.log('========================================\n');
  
  // Test 1: Basic screenshot
  console.log('1. Taking screenshot of homepage...');
  try {
    const filepath = await screenshot.takeScreenshot(
      'https://animalbattlestats.com',
      'test-homepage.png',
      { width: 1200, height: 800 }
    );
    console.log(`   ✓ Saved to: ${filepath}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 2: Animal stats page
  console.log('2. Taking screenshot of animal stats page...');
  try {
    const animal = await api.getRandomAnimal();
    console.log(`   Animal: ${animal.name}`);
    
    const filepath = await screenshot.screenshotAnimalStats(animal);
    console.log(`   ✓ Saved to: ${filepath}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 3: Comparison screenshot
  console.log('3. Taking screenshot of comparison page...');
  try {
    const { animal1, animal2 } = await api.getRandomMatchup();
    console.log(`   Matchup: ${animal1.name} vs ${animal2.name}`);
    
    const filepath = await screenshot.screenshotComparison(animal1, animal2);
    console.log(`   ✓ Saved to: ${filepath}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 4: Rankings screenshot
  console.log('4. Taking screenshot of rankings page...');
  try {
    const filepath = await screenshot.screenshotRankings(10);
    console.log(`   ✓ Saved to: ${filepath}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Test 5: Image URL
  console.log('5. Testing image URL generation...');
  try {
    const animal = await api.getRandomAnimal();
    const imageUrl = screenshot.getAnimalImageUrl(animal);
    console.log(`   Animal: ${animal.name}`);
    console.log(`   Image URL: ${imageUrl}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  console.log('========================================');
  console.log('  Screenshot Test Complete');
  console.log('========================================');
  console.log('\nScreenshots are saved in the ./screenshots/ directory');
}

testScreenshot().catch(console.error);
