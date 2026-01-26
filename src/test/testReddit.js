/**
 * Test Reddit Connection
 * Verifies Reddit API credentials work
 */

import 'dotenv/config';
import reddit from '../platforms/reddit.js';

async function testReddit() {
  console.log('========================================');
  console.log('  Testing Reddit Connection');
  console.log('========================================\n');
  
  // Check if credentials are configured
  const { REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USERNAME, REDDIT_PASSWORD } = process.env;
  
  console.log('1. Checking environment variables...');
  console.log(`   REDDIT_CLIENT_ID: ${REDDIT_CLIENT_ID ? '✓ Set' : '✗ Missing'}`);
  console.log(`   REDDIT_CLIENT_SECRET: ${REDDIT_CLIENT_SECRET ? '✓ Set' : '✗ Missing'}`);
  console.log(`   REDDIT_USERNAME: ${REDDIT_USERNAME ? '✓ Set' : '✗ Missing'}`);
  console.log(`   REDDIT_PASSWORD: ${REDDIT_PASSWORD ? '✓ Set' : '✗ Missing'}\n`);
  
  if (!REDDIT_CLIENT_ID || !REDDIT_CLIENT_SECRET || !REDDIT_USERNAME || !REDDIT_PASSWORD) {
    console.log('Reddit credentials not fully configured.');
    console.log('\nTo set up Reddit API access:\n');
    console.log('1. Go to https://www.reddit.com/prefs/apps');
    console.log('2. Scroll down and click "create another app..."');
    console.log('3. Fill in:');
    console.log('   - Name: ABS-PostBot');
    console.log('   - Select "script"');
    console.log('   - Redirect URI: http://localhost:8080');
    console.log('4. Click "create app"');
    console.log('5. Copy the client ID (under "personal use script")');
    console.log('6. Copy the secret');
    console.log('7. Create a .env file with:');
    console.log('   REDDIT_CLIENT_ID=<your id>');
    console.log('   REDDIT_CLIENT_SECRET=<your secret>');
    console.log('   REDDIT_USERNAME=<your username>');
    console.log('   REDDIT_PASSWORD=<your password>');
    return;
  }
  
  // Test connection
  console.log('2. Testing connection...');
  const connected = await reddit.testConnection();
  
  if (!connected) {
    console.log('\n✗ Connection failed. Check your credentials.\n');
    return;
  }
  
  console.log('\n3. Testing dry run post...');
  try {
    const result = await reddit.postToReddit(
      'test',
      '[TEST] Animal Battle Stats Bot Test Post',
      'This is a test post that would not actually be submitted.',
      { dryRun: true, type: 'test' }
    );
    console.log(`   ✓ Dry run successful`);
    console.log(`   Mock URL: ${result.url}\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Check subreddit access
  console.log('4. Checking subreddit access...');
  const subreddits = ['whowouldwin', 'animals', 'natureismetal'];
  for (const sub of subreddits) {
    const canPost = await reddit.canPostToSubreddit(sub);
    console.log(`   r/${sub}: ${canPost ? '✓ Accessible' : '✗ Cannot access'}`);
  }
  
  console.log('\n========================================');
  console.log('  Reddit Test Complete');
  console.log('========================================');
}

testReddit().catch(console.error);
