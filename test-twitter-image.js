/**
 * Test Twitter Image Upload
 * Tests if the current API tier supports image uploads
 */

import 'dotenv/config';
import { postImageToTwitter, testConnection } from './src/platforms/twitter.js';
import { generateSpotlightImage } from './src/utils/imageGenerator.js';
import { getRandomAnimal, calculatePowerScore } from './src/utils/api.js';

async function testTwitterImage() {
  console.log('='.repeat(60));
  console.log('Twitter Image Upload Test');
  console.log('='.repeat(60));
  
  // Step 1: Test connection
  console.log('\n📡 Testing Twitter connection...');
  const connResult = await testConnection();
  
  if (!connResult.success) {
    console.error('❌ Connection failed:', connResult.error);
    process.exit(1);
  }
  
  console.log(`✅ Connected as @${connResult.username}`);
  
  // Step 2: Generate a test image
  console.log('\n🎨 Generating test image...');
  const animal = await getRandomAnimal();
  
  if (!animal) {
    console.error('❌ Failed to fetch animal from API');
    process.exit(1);
  }
  
  console.log(`   Animal: ${animal.name}`);
  const powerScore = calculatePowerScore(animal);
  console.log(`   Power Score: ${powerScore}`);
  
  const imageResult = await generateSpotlightImage(animal);
  const imageBuffer = imageResult.buffer;
  console.log(`✅ Image generated (${(imageBuffer.length / 1024).toFixed(1)} KB)`);
  
  // Step 3: Try to post with image
  console.log('\n📤 Attempting to post with image...');
  const timestamp = new Date().toISOString().slice(11, 19);
  const text = `🧪 Test: ${animal.name} | Power: ${powerScore} | ${timestamp}`;
  
  console.log(`   Text: "${text}"`);
  
  const result = await postImageToTwitter(imageBuffer, text, { type: 'test' });
  
  console.log('\n' + '='.repeat(60));
  console.log('Result:');
  console.log('='.repeat(60));
  console.log(JSON.stringify(result, null, 2));
  
  if (result.success && result.hasMedia) {
    console.log('\n🎉 SUCCESS! Your Twitter tier supports image uploads!');
  } else if (result.success && !result.hasMedia) {
    console.log('\n⚠️  Tweet posted but WITHOUT image.');
    console.log('   Your tier (likely Free) does not support media uploads.');
    console.log('   You need the Basic tier ($100/mo) for image posting.');
  } else {
    console.log('\n❌ Tweet failed:', result.error);
  }
  
  console.log('\n' + '='.repeat(60));
}

testTwitterImage().catch(console.error);
