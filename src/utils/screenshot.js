/**
 * Screenshot Utility
 * Uses Puppeteer to capture screenshots of Animal Battle Stats pages
 */

import puppeteer from 'puppeteer';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const SCREENSHOT_DIR = './screenshots';

/**
 * Ensure screenshot directory exists
 */
async function ensureDir() {
  if (!existsSync(SCREENSHOT_DIR)) {
    await mkdir(SCREENSHOT_DIR, { recursive: true });
  }
}

/**
 * Launch browser with optimal settings
 */
async function launchBrowser() {
  return puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu'
    ]
  });
}

/**
 * Take a screenshot of a URL
 * @param {string} url - URL to screenshot
 * @param {string} filename - Output filename
 * @param {Object} options - Screenshot options
 * @returns {Promise<string>} Path to screenshot
 */
export async function takeScreenshot(url, filename, options = {}) {
  await ensureDir();
  
  const {
    width = 1200,
    height = 800,
    selector = null,
    waitFor = 2000,
    fullPage = false
  } = options;
  
  const browser = await launchBrowser();
  
  try {
    const page = await browser.newPage();
    
    await page.setViewport({ width, height });
    
    console.log(`Navigating to: ${url}`);
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    
    // Wait for content to load
    await page.waitForTimeout(waitFor);
    
    const filepath = path.join(SCREENSHOT_DIR, filename);
    
    if (selector) {
      // Screenshot specific element
      const element = await page.$(selector);
      if (element) {
        await element.screenshot({ path: filepath });
      } else {
        console.warn(`Selector "${selector}" not found, taking full page screenshot`);
        await page.screenshot({ path: filepath, fullPage });
      }
    } else {
      await page.screenshot({ path: filepath, fullPage });
    }
    
    console.log(`Screenshot saved: ${filepath}`);
    return filepath;
    
  } finally {
    await browser.close();
  }
}

/**
 * Screenshot an animal's stats page
 * @param {Object} animal - Animal object with slug
 * @returns {Promise<string>} Path to screenshot
 */
export async function screenshotAnimalStats(animal) {
  const slug = animal.slug || animal.name.toLowerCase().replace(/\s+/g, '-');
  const url = `https://animalbattlestats.com/stats/${slug}`;
  const filename = `stats-${slug}-${Date.now()}.png`;
  
  return takeScreenshot(url, filename, {
    width: 1200,
    height: 900,
    waitFor: 3000
  });
}

/**
 * Screenshot a comparison between two animals
 * @param {Object} animal1 
 * @param {Object} animal2 
 * @returns {Promise<string>} Path to screenshot
 */
export async function screenshotComparison(animal1, animal2) {
  const slug1 = animal1.slug || animal1.name.toLowerCase().replace(/\s+/g, '-');
  const slug2 = animal2.slug || animal2.name.toLowerCase().replace(/\s+/g, '-');
  const url = `https://animalbattlestats.com/compare?a=${slug1}&b=${slug2}`;
  const filename = `compare-${slug1}-vs-${slug2}-${Date.now()}.png`;
  
  return takeScreenshot(url, filename, {
    width: 1400,
    height: 900,
    waitFor: 3000
  });
}

/**
 * Screenshot the rankings page
 * @param {number} limit - Number of top animals to capture
 * @returns {Promise<string>} Path to screenshot
 */
export async function screenshotRankings(limit = 10) {
  const url = 'https://animalbattlestats.com/rankings';
  const filename = `rankings-top${limit}-${Date.now()}.png`;
  
  return takeScreenshot(url, filename, {
    width: 1200,
    height: 800 + (limit * 50), // Adjust height based on number of rankings
    waitFor: 3000
  });
}

/**
 * Download an animal's image directly (no screenshot needed)
 * @param {Object} animal 
 * @returns {string} Image URL
 */
export function getAnimalImageUrl(animal) {
  const slug = animal.slug || animal.name.toLowerCase().replace(/\s+/g, '-');
  return `https://animalbattlestats.com/images/animals/${slug}.png`;
}

export default {
  takeScreenshot,
  screenshotAnimalStats,
  screenshotComparison,
  screenshotRankings,
  getAnimalImageUrl
};
