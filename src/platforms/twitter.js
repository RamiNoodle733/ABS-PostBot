/**
 * X (Twitter) Platform Module
 * Posts images and content to X using the v2 API
 * 
 * SETUP INSTRUCTIONS:
 * 
 * 1. Go to https://developer.twitter.com/en/portal/dashboard
 * 2. Create a new App (or use existing)
 * 3. In your App settings, go to "User authentication settings"
 * 4. Enable OAuth 1.0a with "Read and write" permissions
 * 5. Get your API keys from "Keys and Tokens" tab:
 *    - API Key (Consumer Key)
 *    - API Secret (Consumer Secret)
 *    - Access Token
 *    - Access Token Secret
 * 6. Add to your .env file or GitHub Secrets:
 *    - TWITTER_API_KEY=<your api key>
 *    - TWITTER_API_SECRET=<your api secret>
 *    - TWITTER_ACCESS_TOKEN=<your access token>
 *    - TWITTER_ACCESS_SECRET=<your access token secret>
 * 
 * Rate Limits:
 * - Free tier: 1,500 tweets/month (~50/day)
 * - Basic tier ($100/mo): 3,000 tweets/month (~100/day)
 */

import crypto from 'crypto';
import fetch from 'node-fetch';
import fs from 'fs';
import { logPost } from '../utils/logger.js';

const TWITTER_API_BASE = 'https://api.twitter.com';
const TWITTER_UPLOAD_BASE = 'https://upload.twitter.com';

/**
 * Generate OAuth 1.0a signature
 */
function generateOAuthSignature(method, url, params, consumerSecret, tokenSecret) {
  const sortedParams = Object.keys(params).sort().map(key => 
    `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`
  ).join('&');
  
  const signatureBase = [
    method.toUpperCase(),
    encodeURIComponent(url),
    encodeURIComponent(sortedParams)
  ].join('&');
  
  const signingKey = `${encodeURIComponent(consumerSecret)}&${encodeURIComponent(tokenSecret)}`;
  
  return crypto.createHmac('sha1', signingKey).update(signatureBase).digest('base64');
}

/**
 * Generate OAuth 1.0a header
 */
function generateOAuthHeader(method, url, extraParams = {}) {
  const apiKey = process.env.TWITTER_API_KEY;
  const apiSecret = process.env.TWITTER_API_SECRET;
  const accessToken = process.env.TWITTER_ACCESS_TOKEN;
  const accessSecret = process.env.TWITTER_ACCESS_SECRET;
  
  if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
    throw new Error('Twitter API credentials not configured');
  }
  
  const oauthParams = {
    oauth_consumer_key: apiKey,
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: accessToken,
    oauth_version: '1.0',
    ...extraParams
  };
  
  const signature = generateOAuthSignature(
    method, 
    url, 
    oauthParams, 
    apiSecret, 
    accessSecret
  );
  
  oauthParams.oauth_signature = signature;
  
  const headerParts = Object.keys(oauthParams)
    .filter(key => key.startsWith('oauth_'))
    .sort()
    .map(key => `${encodeURIComponent(key)}="${encodeURIComponent(oauthParams[key])}"`)
    .join(', ');
  
  return `OAuth ${headerParts}`;
}

/**
 * Upload media to Twitter
 * @param {Buffer} imageBuffer - Image data
 * @returns {Promise<string>} Media ID
 */
async function uploadMedia(imageBuffer) {
  const url = `${TWITTER_UPLOAD_BASE}/1.1/media/upload.json`;
  const base64Image = imageBuffer.toString('base64');
  
  const params = new URLSearchParams();
  params.append('media_data', base64Image);
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': generateOAuthHeader('POST', url),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: params
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Twitter media upload failed: ${response.status} - ${error}`);
  }
  
  const data = await response.json();
  return data.media_id_string;
}

/**
 * Post a tweet with optional media
 * @param {string} text - Tweet text
 * @param {string|null} mediaId - Media ID from uploadMedia
 * @returns {Promise<Object>} Tweet data
 */
async function postTweet(text, mediaId = null) {
  const url = `${TWITTER_API_BASE}/2/tweets`;
  
  const body = { text };
  if (mediaId) {
    body.media = { media_ids: [mediaId] };
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': generateOAuthHeader('POST', url),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Twitter post failed: ${response.status} - ${error}`);
  }
  
  return response.json();
}

/**
 * Post an image with text to X/Twitter
 * @param {Buffer|string} image - Image buffer or file path
 * @param {string} text - Tweet text (max 280 chars)
 * @param {Object} options - Additional options
 */
export async function postImageToTwitter(image, text, options = {}) {
  const isDryRun = process.env.DRY_RUN === 'true' || options.dryRun;
  
  // Check credentials
  if (!process.env.TWITTER_API_KEY && !isDryRun) {
    console.warn('[Twitter] Twitter API credentials not configured - skipping');
    return { success: false, skipped: true, reason: 'not_configured' };
  }
  
  // Truncate text to 280 chars
  const maxLength = 280;
  let tweetText = text;
  if (tweetText.length > maxLength) {
    tweetText = tweetText.substring(0, maxLength - 3) + '...';
  }
  
  console.log(`[Twitter] ${isDryRun ? '[DRY RUN] ' : ''}Posting tweet`);
  
  if (isDryRun) {
    console.log('[Twitter] Text:', tweetText);
    console.log('[Twitter] Image:', typeof image === 'string' ? image : `Buffer (${image.length} bytes)`);
    
    await logPost({
      platform: 'twitter',
      type: options.type || 'image',
      content: tweetText.substring(0, 100),
      hasImage: true,
      dryRun: true
    });
    
    return { success: true, dryRun: true };
  }
  
  try {
    // Get image buffer
    const imageBuffer = typeof image === 'string' 
      ? fs.readFileSync(image) 
      : image;
    
    // Upload media first
    console.log('[Twitter] Uploading media...');
    const mediaId = await uploadMedia(imageBuffer);
    console.log('[Twitter] Media uploaded:', mediaId);
    
    // Post tweet with media
    console.log('[Twitter] Posting tweet...');
    const result = await postTweet(tweetText, mediaId);
    console.log('[Twitter] Tweet posted:', result.data?.id);
    
    await logPost({
      platform: 'twitter',
      type: options.type || 'image',
      content: tweetText.substring(0, 100),
      hasImage: true,
      tweetId: result.data?.id
    });
    
    return { success: true, tweetId: result.data?.id };
    
  } catch (error) {
    console.error('[Twitter] Error:', error.message);
    throw error;
  }
}

/**
 * Post text-only tweet
 * @param {string} text - Tweet text
 * @param {Object} options - Additional options
 */
export async function postToTwitter(text, options = {}) {
  const isDryRun = process.env.DRY_RUN === 'true' || options.dryRun;
  
  if (!process.env.TWITTER_API_KEY && !isDryRun) {
    console.warn('[Twitter] Twitter API credentials not configured - skipping');
    return { success: false, skipped: true, reason: 'not_configured' };
  }
  
  const maxLength = 280;
  let tweetText = text;
  if (tweetText.length > maxLength) {
    tweetText = tweetText.substring(0, maxLength - 3) + '...';
  }
  
  console.log(`[Twitter] ${isDryRun ? '[DRY RUN] ' : ''}Posting text tweet`);
  
  if (isDryRun) {
    console.log('[Twitter] Text:', tweetText);
    await logPost({
      platform: 'twitter',
      type: 'text',
      content: tweetText.substring(0, 100),
      dryRun: true
    });
    return { success: true, dryRun: true };
  }
  
  const result = await postTweet(tweetText);
  
  await logPost({
    platform: 'twitter',
    type: 'text',
    content: tweetText.substring(0, 100),
    tweetId: result.data?.id
  });
  
  return { success: true, tweetId: result.data?.id };
}

/**
 * Test Twitter connection
 */
export async function testConnection() {
  if (!process.env.TWITTER_API_KEY) {
    return { success: false, error: 'Credentials not configured' };
  }
  
  try {
    const url = `${TWITTER_API_BASE}/2/users/me`;
    const response = await fetch(url, {
      headers: {
        'Authorization': generateOAuthHeader('GET', url)
      }
    });
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`${response.status} - ${error}`);
    }
    
    const data = await response.json();
    console.log('[Twitter] Connected as:', data.data?.username);
    return { success: true, username: data.data?.username };
  } catch (error) {
    console.error('[Twitter] Connection test failed:', error.message);
    return { success: false, error: error.message };
  }
}

export default {
  postImageToTwitter,
  postToTwitter,
  testConnection
};
