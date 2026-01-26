/**
 * Logging Utility
 * Tracks all posts made by the bot
 */

import { appendFile, readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';

const LOG_FILE = './logs/posts.json';
const LOG_DIR = './logs';

/**
 * Ensure log directory and file exist
 */
async function ensureLogFile() {
  const { mkdir } = await import('fs/promises');
  
  if (!existsSync(LOG_DIR)) {
    await mkdir(LOG_DIR, { recursive: true });
  }
  
  if (!existsSync(LOG_FILE)) {
    await writeFile(LOG_FILE, '[]');
  }
}

/**
 * Log a post
 * @param {Object} post - Post details
 */
export async function logPost(post) {
  await ensureLogFile();
  
  const logs = await getLogs();
  
  logs.push({
    ...post,
    timestamp: new Date().toISOString(),
    id: `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  });
  
  await writeFile(LOG_FILE, JSON.stringify(logs, null, 2));
  
  console.log(`[LOG] Post recorded: ${post.platform} - ${post.type}`);
}

/**
 * Get all logs
 * @returns {Promise<Array>}
 */
export async function getLogs() {
  await ensureLogFile();
  
  const data = await readFile(LOG_FILE, 'utf-8');
  return JSON.parse(data);
}

/**
 * Get logs filtered by criteria
 * @param {Object} filters - Filter criteria
 * @returns {Promise<Array>}
 */
export async function getFilteredLogs(filters = {}) {
  const logs = await getLogs();
  
  return logs.filter(log => {
    if (filters.platform && log.platform !== filters.platform) return false;
    if (filters.type && log.type !== filters.type) return false;
    if (filters.since) {
      const since = new Date(filters.since);
      if (new Date(log.timestamp) < since) return false;
    }
    return true;
  });
}

/**
 * Check if a similar post was made recently
 * @param {string} platform 
 * @param {string} type 
 * @param {number} hoursAgo 
 * @returns {Promise<boolean>}
 */
export async function wasPostedRecently(platform, type, hoursAgo = 24) {
  const since = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
  const recentLogs = await getFilteredLogs({ platform, type, since: since.toISOString() });
  return recentLogs.length > 0;
}

/**
 * Get statistics about posts
 * @returns {Promise<Object>}
 */
export async function getStats() {
  const logs = await getLogs();
  
  const stats = {
    total: logs.length,
    byPlatform: {},
    byType: {},
    last24Hours: 0,
    lastWeek: 0
  };
  
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const week = 7 * day;
  
  for (const log of logs) {
    // By platform
    stats.byPlatform[log.platform] = (stats.byPlatform[log.platform] || 0) + 1;
    
    // By type
    stats.byType[log.type] = (stats.byType[log.type] || 0) + 1;
    
    // Time-based
    const logTime = new Date(log.timestamp).getTime();
    if (now - logTime < day) stats.last24Hours++;
    if (now - logTime < week) stats.lastWeek++;
  }
  
  return stats;
}

export default {
  logPost,
  getLogs,
  getFilteredLogs,
  wasPostedRecently,
  getStats
};
