/**
 * Discord Platform Module
 * Posts content to Discord using webhooks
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
import { logPost } from '../utils/logger.js';

/**
 * Post to Discord webhook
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
 * Create a rich embed for Discord
 * @param {Object} options - Embed options
 * @returns {Object} Discord embed object
 */
export function createEmbed(options) {
  const embed = {
    type: 'rich'
  };
  
  if (options.title) embed.title = options.title.substring(0, 256);
  if (options.description) embed.description = options.description.substring(0, 4096);
  if (options.url) embed.url = options.url;
  if (options.color) embed.color = options.color;
  if (options.timestamp) embed.timestamp = options.timestamp;
  
  if (options.author) {
    embed.author = {
      name: options.author.name?.substring(0, 256),
      url: options.author.url,
      icon_url: options.author.iconUrl
    };
  }
  
  if (options.thumbnail) {
    embed.thumbnail = { url: options.thumbnail };
  }
  
  if (options.image) {
    embed.image = { url: options.image };
  }
  
  if (options.footer) {
    embed.footer = {
      text: options.footer.text?.substring(0, 2048),
      icon_url: options.footer.iconUrl
    };
  }
  
  if (options.fields && options.fields.length > 0) {
    embed.fields = options.fields.slice(0, 25).map(field => ({
      name: field.name?.substring(0, 256) || '\u200b',
      value: field.value?.substring(0, 1024) || '\u200b',
      inline: !!field.inline
    }));
  }
  
  return embed;
}

/**
 * Post an animal spotlight to Discord
 * @param {Object} spotlight - Spotlight content from animalSpotlight.js
 */
export async function postSpotlight(spotlight, options = {}) {
  if (spotlight.embed) {
    return postToDiscord(spotlight, { ...options, type: 'spotlight' });
  }
  
  // Create embed from spotlight data
  const embed = createEmbed({
    title: spotlight.title,
    description: spotlight.body.substring(0, 2000),
    url: spotlight.url,
    color: 0x4CAF50,
    thumbnail: spotlight.imageUrl,
    footer: { text: 'Animal Battle Stats Database | animalbattlestats.com' },
    timestamp: new Date().toISOString()
  });
  
  return postToDiscord({ embed }, { ...options, type: 'spotlight' });
}

/**
 * Post a matchup to Discord
 * @param {Object} matchup - Matchup content from matchups.js
 */
export async function postMatchup(matchup, options = {}) {
  if (matchup.embed) {
    return postToDiscord(matchup, { ...options, type: 'matchup' });
  }
  
  const embed = createEmbed({
    title: matchup.title,
    description: matchup.body.substring(0, 2000),
    url: matchup.compareUrl,
    color: 0xFF5722,
    footer: { text: 'Animal Battle Stats | animalbattlestats.com' },
    timestamp: new Date().toISOString()
  });
  
  return postToDiscord({ embed }, { ...options, type: 'matchup' });
}

/**
 * Post rankings to Discord
 * @param {Object} rankings - Rankings content from rankings.js
 */
export async function postRankings(rankings, options = {}) {
  if (rankings.embed) {
    return postToDiscord(rankings, { ...options, type: 'rankings' });
  }
  
  const embed = createEmbed({
    title: rankings.title,
    description: rankings.body.substring(0, 2000),
    url: rankings.url,
    color: 0xFFD700,
    footer: { text: 'Animal Battle Stats | animalbattlestats.com' },
    timestamp: new Date().toISOString()
  });
  
  return postToDiscord({ embed }, { ...options, type: 'rankings' });
}

/**
 * Post a fun fact to Discord
 * @param {Object} fact - Fun fact content from funFacts.js
 */
export async function postFunFact(fact, options = {}) {
  if (fact.embed) {
    return postToDiscord(fact, { ...options, type: 'funfact' });
  }
  
  const embed = createEmbed({
    title: fact.title,
    description: fact.body.substring(0, 2000),
    url: fact.url,
    color: 0x9C27B0,
    thumbnail: fact.imageUrl,
    footer: { text: 'Animal Battle Stats | animalbattlestats.com' },
    timestamp: new Date().toISOString()
  });
  
  return postToDiscord({ embed }, { ...options, type: 'funfact' });
}

/**
 * Test Discord webhook connection
 */
export async function testConnection() {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  
  if (!webhookUrl) {
    console.error('[Discord] No webhook URL configured');
    return false;
  }
  
  try {
    // Just validate the webhook exists by extracting info
    const response = await fetch(webhookUrl);
    
    if (response.ok) {
      const data = await response.json();
      console.log(`[Discord] Webhook connected: ${data.name} in #${data.channel_id}`);
      return true;
    } else {
      console.error('[Discord] Invalid webhook URL');
      return false;
    }
  } catch (error) {
    console.error('[Discord] Connection test failed:', error.message);
    return false;
  }
}

export default {
  postToDiscord,
  createEmbed,
  postSpotlight,
  postMatchup,
  postRankings,
  postFunFact,
  testConnection
};
