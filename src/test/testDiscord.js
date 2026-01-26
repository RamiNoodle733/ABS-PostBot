/**
 * Test Discord Connection
 * Verifies Discord webhook works
 */

import 'dotenv/config';
import discord from '../platforms/discord.js';

async function testDiscord() {
  console.log('========================================');
  console.log('  Testing Discord Connection');
  console.log('========================================\n');
  
  // Check if webhook is configured
  const { DISCORD_WEBHOOK_URL } = process.env;
  
  console.log('1. Checking environment variables...');
  console.log(`   DISCORD_WEBHOOK_URL: ${DISCORD_WEBHOOK_URL ? '✓ Set' : '✗ Missing'}\n`);
  
  if (!DISCORD_WEBHOOK_URL) {
    console.log('Discord webhook not configured.');
    console.log('\nTo set up a Discord webhook:\n');
    console.log('1. Open Discord and go to your server');
    console.log('2. Go to Server Settings > Integrations > Webhooks');
    console.log('3. Click "New Webhook"');
    console.log('4. Configure:');
    console.log('   - Name: Animal Battle Stats Bot');
    console.log('   - Channel: Select your channel');
    console.log('5. Click "Copy Webhook URL"');
    console.log('6. Add to your .env file:');
    console.log('   DISCORD_WEBHOOK_URL=<your webhook url>');
    return;
  }
  
  // Test connection
  console.log('2. Testing webhook connection...');
  const connected = await discord.testConnection();
  
  if (!connected) {
    console.log('\n✗ Connection failed. Check your webhook URL.\n');
    return;
  }
  
  // Test dry run
  console.log('\n3. Testing dry run post...');
  try {
    const testEmbed = discord.createEmbed({
      title: 'Test Post - Animal Battle Stats',
      description: 'This is a test message from the ABS-PostBot.',
      color: 0x4CAF50,
      fields: [
        { name: 'Test Field', value: 'Test value', inline: true }
      ],
      footer: { text: 'Test message - not actually posted' }
    });
    
    const result = await discord.postToDiscord({ embed: testEmbed }, { dryRun: true, type: 'test' });
    console.log(`   ✓ Dry run successful\n`);
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}\n`);
  }
  
  // Option to send real test
  console.log('4. Send a real test message?');
  console.log('   To send a real test message to your Discord channel,');
  console.log('   run: npm run test:discord -- --live\n');
  
  const args = process.argv.slice(2);
  if (args.includes('--live')) {
    console.log('   Sending live test message...');
    try {
      const testEmbed = discord.createEmbed({
        title: 'ABS-PostBot Connection Test',
        description: 'The Animal Battle Stats bot is connected and working correctly.',
        color: 0x4CAF50,
        fields: [
          { name: 'Status', value: 'Connected', inline: true },
          { name: 'Time', value: new Date().toISOString(), inline: true }
        ],
        footer: { text: 'animalbattlestats.com' }
      });
      
      await discord.postToDiscord({ embed: testEmbed }, { type: 'test' });
      console.log('   ✓ Test message sent! Check your Discord channel.\n');
    } catch (error) {
      console.log(`   ✗ Error: ${error.message}\n`);
    }
  }
  
  console.log('========================================');
  console.log('  Discord Test Complete');
  console.log('========================================');
}

testDiscord().catch(console.error);
