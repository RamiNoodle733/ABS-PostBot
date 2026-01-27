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
 * - Free tier: 1,500 tweets/month (~50/day) - TEXT ONLY, no media
 * - Basic tier ($100/mo): 3,000 tweets/month with media upload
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
 * Generate OAuth 1.0a header for v2 API (Bearer-style OAuth 1.0a)
 */
function generateOAuth1Header(method, url, bodyParams = {}) {
  const apiKey = process.env.TWITTER_API_KEY;
  const apiSecret = process.env.TWITTER_API_SECRET;
  const accessToken = process.env.TWITTER_ACCESS_TOKEN;
  const accessSecret = process.env.TWITTER_ACCESS_SECRET;
  
  if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
    throw new Error('Twitter API credentials not configured');
  }
  
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomBytes(16).toString('hex');
  
  const oauthParams = {
    oauth_consumer_key: apiKey,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: timestamp,
    oauth_token: accessToken,
    oauth_version: '1.0'
  };
  
  // Combine oauth params with body params for signature (but not for JSON bodies)
  const allParams = { ...oauthParams, ...bodyParams };
  
  const signature = generateOAuthSignature(
    method, 
    url, 
    allParams, 
    apiSecret, 
    accessSecret
  );
  
  oauthParams.oauth_signature = signature;
  
  const headerParts = Object.keys(oauthParams)
    .sort()
    .map(key => `${encodeURIComponent(key)}="${encodeURIComponent(oauthParams[key])}"`)
    .join(', ');
  
  return `OAuth ${headerParts}`;
}

/**
 * Upload media to Twitter using chunked upload (for larger files)
 * This is more reliable than simple upload for PNG images
 * @param {Buffer} imageBuffer - Image data
 * @returns {Promise<string>} Media ID
 */
async function uploadMedia(imageBuffer) {
  const totalBytes = imageBuffer.length;
  const mediaType = 'image/png';
  
  console.log(`[Twitter] Uploading ${(totalBytes / 1024).toFixed(1)} KB as ${mediaType}`);
  
  // INIT - Start the upload
  const initUrl = `${TWITTER_UPLOAD_BASE}/1.1/media/upload.json`;
  const initParams = {
    command: 'INIT',
    total_bytes: totalBytes.toString(),
    media_type: mediaType
  };
  
  const initHeader = generateOAuth1Header('POST', initUrl, initParams);
  const initBody = new URLSearchParams(initParams);
  
  const initResponse = await fetch(initUrl, {
    method: 'POST',
    headers: {
      'Authorization': initHeader,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: initBody
  });
  
  if (!initResponse.ok) {
    const error = await initResponse.text();
    throw new Error(`Twitter media INIT failed: ${initResponse.status} - ${error}`);
  }
  
  const initData = await initResponse.json();
  const mediaId = initData.media_id_string;
  console.log(`[Twitter] INIT complete, media_id: ${mediaId}`);
  
  // APPEND - Upload the actual data using multipart/form-data
  // For multipart, OAuth signature should NOT include body params
  const base64Data = imageBuffer.toString('base64');
  const chunkSize = 5 * 1024 * 1024; // 5MB chunks (base64)
  const chunks = Math.ceil(base64Data.length / chunkSize);
  
  for (let i = 0; i < chunks; i++) {
    const chunk = base64Data.slice(i * chunkSize, (i + 1) * chunkSize);
    
    // For APPEND with multipart, don't include body in signature
    const appendHeader = generateOAuth1Header('POST', initUrl, {});
    
    // Create multipart form-data boundary
    const boundary = `----WebKitFormBoundary${crypto.randomBytes(16).toString('hex')}`;
    
    // Build multipart body manually
    const bodyParts = [];
    bodyParts.push(`--${boundary}`);
    bodyParts.push('Content-Disposition: form-data; name="command"');
    bodyParts.push('');
    bodyParts.push('APPEND');
    
    bodyParts.push(`--${boundary}`);
    bodyParts.push('Content-Disposition: form-data; name="media_id"');
    bodyParts.push('');
    bodyParts.push(mediaId);
    
    bodyParts.push(`--${boundary}`);
    bodyParts.push('Content-Disposition: form-data; name="segment_index"');
    bodyParts.push('');
    bodyParts.push(i.toString());
    
    bodyParts.push(`--${boundary}`);
    bodyParts.push('Content-Disposition: form-data; name="media_data"');
    bodyParts.push('');
    bodyParts.push(chunk);
    
    bodyParts.push(`--${boundary}--`);
    
    const bodyString = bodyParts.join('\r\n');
    
    const appendResponse = await fetch(initUrl, {
      method: 'POST',
      headers: {
        'Authorization': appendHeader,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: bodyString
    });
    
    if (!appendResponse.ok) {
      const error = await appendResponse.text();
      throw new Error(`Twitter media APPEND failed: ${appendResponse.status} - ${error}`);
    }
    
    console.log(`[Twitter] APPEND chunk ${i + 1}/${chunks} complete`);
  }
  
  // FINALIZE - Complete the upload
  const finalizeParams = {
    command: 'FINALIZE',
    media_id: mediaId
  };
  
  const finalizeHeader = generateOAuth1Header('POST', initUrl, finalizeParams);
  const finalizeBody = new URLSearchParams(finalizeParams);
  
  const finalizeResponse = await fetch(initUrl, {
    method: 'POST',
    headers: {
      'Authorization': finalizeHeader,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: finalizeBody
  });
  
  if (!finalizeResponse.ok) {
    const error = await finalizeResponse.text();
    throw new Error(`Twitter media FINALIZE failed: ${finalizeResponse.status} - ${error}`);
  }
  
  const finalizeData = await finalizeResponse.json();
  console.log(`[Twitter] FINALIZE complete`);
  
  return finalizeData.media_id_string;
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
  
  // For v2 API with JSON body, only oauth params go in signature
  const oauthHeader = generateOAuth1Header('POST', url, {});
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': oauthHeader,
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
 * Falls back to text-only if media upload fails (free tier limitation)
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
    
    let mediaId = null;
    
    // Try to upload media (may fail on free tier)
    try {
      console.log('[Twitter] Uploading media...');
      mediaId = await uploadMedia(imageBuffer);
      console.log('[Twitter] Media uploaded:', mediaId);
    } catch (mediaError) {
      console.warn('[Twitter] Media upload failed (free tier may not support media):', mediaError.message);
      console.log('[Twitter] Falling back to text-only tweet...');
    }
    
    // Post tweet (with or without media)
    console.log('[Twitter] Posting tweet...');
    const result = await postTweet(tweetText, mediaId);
    console.log('[Twitter] Tweet posted:', result.data?.id);
    
    await logPost({
      platform: 'twitter',
      type: options.type || 'image',
      content: tweetText.substring(0, 100),
      hasImage: !!mediaId,
      tweetId: result.data?.id
    });
    
    return { success: true, tweetId: result.data?.id, hasMedia: !!mediaId };
    
  } catch (error) {
    console.error('[Twitter] Error:', error.message);
    // Return failure but don't throw - let other platforms continue
    return { success: false, error: error.message };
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
  
  try {
    const result = await postTweet(tweetText);
    
    await logPost({
      platform: 'twitter',
      type: 'text',
      content: tweetText.substring(0, 100),
      tweetId: result.data?.id
    });
    
    return { success: true, tweetId: result.data?.id };
  } catch (error) {
    console.error('[Twitter] Error:', error.message);
    return { success: false, error: error.message };
  }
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
    const oauthHeader = generateOAuth1Header('GET', url, {});
    
    const response = await fetch(url, {
      headers: {
        'Authorization': oauthHeader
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
