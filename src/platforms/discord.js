/**
 * Discord Platform Module
 * Posts images and content to Discord using webhooks
 * 
 * SETUP INSTRUCTIONS:
 * 
 * 1. Open Discord and go to your server
 * 2. Go to Server Settings > Integrations > Webhooks
 * 3. Click "New Webhook"
 * 4. Configure:
 *    - Name: "Animal Battle Stats Bot" (or any name)
 *    - Channel: Select the channel to post to
 *    - Avatar: Optional - upload an image
 * 5. Click "Copy Webhook URL"
 * 6. Add to your .env file:
 *    - DISCORD_WEBHOOK_URL=<your webhook url>
 * 
 * The webhook URL looks like:
 * https://discord.com/api/webhooks/1234567890/abcdefg...
 */

import fetch from 'node-fetch';
import fs from 'fs';
import { logPost } from '../utils/logger.js';

/**
 * Post an image with caption to Discord
 * @param {Buffer|string} image - Image buffer or file path
 * @param {string} caption - Text caption for the image
 * @param {Object} options - Additional options
 */
export async function postImageToDiscord(image, caption, options = {}) {
  const webhookUrl = options.webhookUrl || process.env.DISCORD_WEBHOOK_URL;
  const isDryRun = process.env.DRY_RUN === 'true' || options.dryRun;
  
  if (!webhookUrl) {
    throw new Error('Discord webhook URL not configured. See discord.js for setup instructions.');
  }
  
  console.log(`[Discord] ${isDryRun ? '[DRY RUN] ' : ''}Posting image to webhook`);
  
  if (isDryRun) {
    console.log('[Discord] Caption:', caption);
    console.log('[Discord] Image:', typeof image === 'string' ? image : `Buffer (${image.length} bytes)`);
    
    await logPost({
      platform: 'discord',
      type: options.type || 'image',
      content: caption?.substring(0, 100),
      hasImage: true,
      dryRun: true
    });
    
    return { success: true, dryRun: true };
  }
  
  try {
    // Get image buffer
    const imageBuffer = typeof image === 'string' ? fs.readFileSync(image) : image;
    const filename = options.filename || 'stats.png';
    
    // Build multipart form data manually
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).slice(2);
    
    const payload = {
      username: options.username || 'Animal Battle Stats',
      avatar_url: options.avatarUrl || 'https://animalbattlestats.com/images/logo.png',
      content: caption || ''
    };
    
    // Construct the multipart body
    let body = '';
    body += `--${boundary}\r\n`;
    body += `Content-Disposition: form-data; name="payload_json"\r\n\r\n`;
    body += JSON.stringify(payload) + '\r\n';
    body += `--${boundary}\r\n`;
    body += `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n`;
    body += `Content-Type: image/png\r\n\r\n`;
    
    // Combine text and binary parts
    const textPart = Buffer.from(body, 'utf-8');
    const endPart = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf-8');
    const fullBody = Buffer.concat([textPart, imageBuffer, endPart]);
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: fullBody
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Discord API error: ${response.status} - ${errorText}`);
    }
    
    console.log('[Discord] Image posted successfully');
    
    await logPost({
      platform: 'discord',
      type: options.type || 'image',
      content: caption?.substring(0, 100),
      hasImage: true
    });
    
    return { success: true };
    
  } catch (error) {
    console.error('[Discord] Error posting image:', error.message);
    throw error;
  }
}

/**
 * Post text/embed to Discord webhook (legacy support)
 * @param {Object} content - Content to post
 * @param {Object} options - Additional options
 */
export async function postToDiscord(content, options = {}) {
  const webhookUrl = options.webhookUrl || process.env.DISCORD_WEBHOOK_URL;
  const isDryRun = process.env.DRY_RUN === 'true' || options.dryRun;
  
  if (!webhookUrl) {
    throw new Error('Discord webhook URL not configured. See discord.js for setup instructions.');
  }
  
  // Build the payload
  const payload = {
    username: options.username || 'Animal Battle Stats',
    avatar_url: options.avatarUrl || 'https://animalbattlestats.com/images/logo.png'
  };
  
  // Handle different content types
  if (typeof content === 'string') {
    payload.content = content;
  } else if (content.embed) {
    payload.embeds = [content.embed];
    if (content.content) {
      payload.content = content.content;
    }
  } else if (content.embeds) {
    payload.embeds = content.embeds;
    if (content.content) {
      payload.content = content.content;
    }
  } else {
    payload.content = content.body || content.text || JSON.stringify(content);
  }
  
  console.log(`[Discord] ${isDryRun ? '[DRY RUN] ' : ''}Posting to webhook`);
  
  if (isDryRun) {
    console.log('[Discord] Payload preview:', JSON.stringify(payload, null, 2).substring(0, 500));
    
    await logPost({
      platform: 'discord',
      type: options.type || 'unknown',
      content: payload.content?.substring(0, 100),
      hasEmbed: !!payload.embeds,
      dryRun: true
    });
    
    return { success: true, dryRun: true };
  }
  
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Discord API error: ${response.status} - ${errorText}`);
    }
    
    console.log('[Discord] Posted successfully');
    
    await logPost({
      platform: 'discord',
      type: options.type || 'unknown',
      content: payload.content?.substring(0, 100),
      hasEmbed: !!payload.embeds
    });
    
    return { success: true };
    
  } catch (error) {
    console.error('[Discord] Error posting:', error.message);
    throw error;
  }
}

/**
 * Test webhook connection
 */
export async function testConnection() {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  
  if (!webhookUrl) {
    return { success: false, error: 'DISCORD_WEBHOOK_URL not set' };
  }
  
  try {
    // Get webhook info
    const response = await fetch(webhookUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    console.log(`[Discord] Webhook connected: ${data.name} in #${data.channel_id}`);
    
    return { 
      success: true, 
      name: data.name,
      channelId: data.channel_id
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export default {
  postToDiscord,
  postImageToDiscord,
  testConnection
};
