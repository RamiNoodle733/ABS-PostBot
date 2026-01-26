/**
 * Image Generator for Animal Battle Stats
 * Creates professional stat cards, comparison images, and infographics
 */

import { createCanvas, loadImage, registerFont } from 'canvas';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.join(__dirname, '../../assets');
const OUTPUT_DIR = path.join(__dirname, '../../generated');

// Ensure directories exist
if (!fs.existsSync(ASSETS_DIR)) fs.mkdirSync(ASSETS_DIR, { recursive: true });
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// Color scheme
const COLORS = {
  background: '#0a0a0f',
  backgroundGradientStart: '#0a0a0f',
  backgroundGradientEnd: '#1a1a2e',
  cardBackground: '#16161a',
  cardBorder: '#2a2a3e',
  primary: '#4ade80',       // Green accent
  secondary: '#60a5fa',     // Blue accent
  attack: '#ef4444',        // Red
  defense: '#3b82f6',       // Blue
  agility: '#22c55e',       // Green
  stamina: '#f59e0b',       // Amber
  intelligence: '#a855f7',  // Purple
  special: '#ec4899',       // Pink
  textPrimary: '#ffffff',
  textSecondary: '#a1a1aa',
  textMuted: '#71717a',
  gold: '#ffd700',
  silver: '#c0c0c0',
  bronze: '#cd7f32'
};

// Stat colors mapping
const STAT_COLORS = {
  attack: COLORS.attack,
  defense: COLORS.defense,
  agility: COLORS.agility,
  stamina: COLORS.stamina,
  intelligence: COLORS.intelligence,
  special: COLORS.special
};

/**
 * Fetch and cache the ABS logo
 */
let cachedLogo = null;
async function getLogo() {
  if (cachedLogo) return cachedLogo;
  
  const logoPath = path.join(ASSETS_DIR, 'logo.png');
  
  if (fs.existsSync(logoPath)) {
    cachedLogo = await loadImage(logoPath);
    return cachedLogo;
  }
  
  // Download and cache
  const response = await fetch('https://animalbattlestats.com/images/logo.png');
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  fs.writeFileSync(logoPath, buffer);
  cachedLogo = await loadImage(logoPath);
  return cachedLogo;
}

/**
 * Fetch animal image
 */
async function getAnimalImage(imageUrl) {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error('Image not found');
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return await loadImage(buffer);
  } catch (error) {
    console.log(`[ImageGen] Could not load image: ${imageUrl}`);
    return null;
  }
}

/**
 * Draw rounded rectangle
 */
function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draw a stat bar
 */
function drawStatBar(ctx, x, y, width, height, value, maxValue, color, label, showValue = true) {
  const percentage = Math.min(value / maxValue, 1);
  const barWidth = width - 120; // Leave space for label and value
  
  // Label
  ctx.fillStyle = COLORS.textSecondary;
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(label.toUpperCase(), x, y + height / 2 + 5);
  
  // Background bar
  const barX = x + 100;
  ctx.fillStyle = '#2a2a3e';
  roundRect(ctx, barX, y, barWidth, height, 4);
  ctx.fill();
  
  // Filled bar with gradient
  if (percentage > 0) {
    const gradient = ctx.createLinearGradient(barX, y, barX + barWidth * percentage, y);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, adjustColor(color, -20));
    ctx.fillStyle = gradient;
    roundRect(ctx, barX, y, barWidth * percentage, height, 4);
    ctx.fill();
  }
  
  // Value
  if (showValue) {
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(value).toString(), x + width, y + height / 2 + 5);
  }
}

/**
 * Adjust color brightness
 */
function adjustColor(color, amount) {
  const hex = color.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(hex.slice(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(hex.slice(2, 4), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(hex.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Draw power score circle
 */
function drawPowerScore(ctx, x, y, radius, score, label = 'POWER') {
  const percentage = score / 100;
  
  // Background circle
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1a2e';
  ctx.fill();
  ctx.strokeStyle = '#2a2a3e';
  ctx.lineWidth = 3;
  ctx.stroke();
  
  // Progress arc
  ctx.beginPath();
  ctx.arc(x, y, radius - 8, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * percentage));
  ctx.strokeStyle = score >= 70 ? COLORS.primary : score >= 50 ? COLORS.secondary : COLORS.stamina;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  
  // Score text
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = `bold ${radius * 0.6}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(Math.round(score).toString(), x, y - 5);
  
  // Label
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = `bold ${radius * 0.25}px Arial`;
  ctx.fillText(label, x, y + radius * 0.35);
}

/**
 * Add watermark/branding
 */
async function addBranding(ctx, width, height) {
  const logo = await getLogo();
  
  // Logo in corner
  const logoSize = 40;
  ctx.globalAlpha = 0.9;
  ctx.drawImage(logo, width - logoSize - 20, height - logoSize - 15, logoSize, logoSize);
  
  // URL text
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '14px Arial';
  ctx.textAlign = 'right';
  ctx.fillText('animalbattlestats.com', width - logoSize - 30, height - 25);
  ctx.globalAlpha = 1;
}

/**
 * Draw background with gradient and subtle pattern
 */
function drawBackground(ctx, width, height) {
  // Gradient background
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, COLORS.backgroundGradientStart);
  gradient.addColorStop(1, COLORS.backgroundGradientEnd);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  // Subtle grid pattern
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
  ctx.lineWidth = 1;
  for (let i = 0; i < width; i += 30) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, height);
    ctx.stroke();
  }
  for (let i = 0; i < height; i += 30) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }
}

// =============================================================================
// SPOTLIGHT IMAGE
// =============================================================================

/**
 * Generate an animal spotlight image
 */
export async function generateSpotlightImage(animal) {
  const width = 1200;
  const height = 675; // 16:9 ratio
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Background
  drawBackground(ctx, width, height);
  
  // Main card background
  ctx.fillStyle = 'rgba(22, 22, 26, 0.9)';
  roundRect(ctx, 30, 30, width - 60, height - 60, 20);
  ctx.fill();
  ctx.strokeStyle = COLORS.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Animal image section (left side)
  const animalImg = await getAnimalImage(`https://animalbattlestats.com${animal.image}`);
  if (animalImg) {
    // Circular mask for animal image
    const imgX = 180;
    const imgY = height / 2;
    const imgRadius = 140;
    
    ctx.save();
    ctx.beginPath();
    ctx.arc(imgX, imgY, imgRadius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(animalImg, imgX - imgRadius, imgY - imgRadius, imgRadius * 2, imgRadius * 2);
    ctx.restore();
    
    // Border around image
    ctx.beginPath();
    ctx.arc(imgX, imgY, imgRadius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.primary;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  
  // Animal name
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = 'bold 48px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(animal.name.toUpperCase(), 360, 100);
  
  // Scientific name
  if (animal.scientific_name) {
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = 'italic 20px Arial';
    ctx.fillText(animal.scientific_name, 360, 130);
  }
  
  // Class/Type badge
  if (animal.class) {
    ctx.fillStyle = COLORS.primary;
    ctx.font = 'bold 14px Arial';
    const badgeText = animal.class.toUpperCase();
    const badgeWidth = ctx.measureText(badgeText).width + 20;
    
    roundRect(ctx, 360, 145, badgeWidth, 28, 14);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
    ctx.fill();
    ctx.strokeStyle = COLORS.primary;
    ctx.lineWidth = 1;
    ctx.stroke();
    
    ctx.fillStyle = COLORS.primary;
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, 360 + badgeWidth / 2, 164);
  }
  
  // Stats section
  const statsX = 360;
  const statsY = 200;
  const barHeight = 22;
  const barSpacing = 38;
  const barWidth = 480;
  
  const stats = [
    { key: 'attack', label: 'Attack', value: animal.attack },
    { key: 'defense', label: 'Defense', value: animal.defense },
    { key: 'agility', label: 'Agility', value: animal.agility },
    { key: 'stamina', label: 'Stamina', value: animal.stamina },
    { key: 'intelligence', label: 'Intel', value: animal.intelligence },
    { key: 'special', label: 'Special', value: animal.special }
  ];
  
  stats.forEach((stat, index) => {
    drawStatBar(
      ctx, 
      statsX, 
      statsY + index * barSpacing, 
      barWidth, 
      barHeight, 
      stat.value || 0, 
      100, 
      STAT_COLORS[stat.key], 
      stat.label
    );
  });
  
  // Power score
  const powerScore = calculatePowerScore(animal);
  drawPowerScore(ctx, width - 150, height / 2, 80, powerScore);
  
  // Tier badge
  const tier = getTier(powerScore);
  ctx.fillStyle = tier.color;
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(tier.label, width - 150, height / 2 + 110);
  
  // Branding
  await addBranding(ctx, width, height);
  
  // Save and return
  const filename = `spotlight-${animal.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created spotlight image: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// MATCHUP IMAGE
// =============================================================================

/**
 * Generate a VS matchup comparison image
 */
export async function generateMatchupImage(animal1, animal2) {
  const width = 1200;
  const height = 675;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Background
  drawBackground(ctx, width, height);
  
  // Main card
  ctx.fillStyle = 'rgba(22, 22, 26, 0.9)';
  roundRect(ctx, 30, 30, width - 60, height - 60, 20);
  ctx.fill();
  
  // VS divider line
  ctx.strokeStyle = COLORS.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2, 100);
  ctx.lineTo(width / 2, height - 80);
  ctx.stroke();
  
  // VS circle
  ctx.beginPath();
  ctx.arc(width / 2, height / 2 - 50, 40, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.attack;
  ctx.fill();
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VS', width / 2, height / 2 - 50);
  
  // Draw both animals
  const animals = [
    { animal: animal1, x: width / 4, align: 'center' },
    { animal: animal2, x: (width / 4) * 3, align: 'center' }
  ];
  
  for (const { animal, x, align } of animals) {
    // Animal image
    const animalImg = await getAnimalImage(`https://animalbattlestats.com${animal.image}`);
    if (animalImg) {
      const imgRadius = 80;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, 160, imgRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(animalImg, x - imgRadius, 160 - imgRadius, imgRadius * 2, imgRadius * 2);
      ctx.restore();
      
      ctx.beginPath();
      ctx.arc(x, 160, imgRadius + 2, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.cardBorder;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    
    // Name
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(animal.name.toUpperCase(), x, 270);
    
    // Power score
    const power = calculatePowerScore(animal);
    ctx.fillStyle = power >= 70 ? COLORS.primary : power >= 50 ? COLORS.secondary : COLORS.textSecondary;
    ctx.font = 'bold 36px Arial';
    ctx.fillText(Math.round(power).toString(), x, 310);
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '14px Arial';
    ctx.fillText('POWER', x, 330);
  }
  
  // Stat comparison bars
  const statsY = 370;
  const barHeight = 16;
  const barSpacing = 36;
  const statsList = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
  const statLabels = ['ATK', 'DEF', 'AGI', 'STA', 'INT', 'SPL'];
  
  statsList.forEach((stat, index) => {
    const y = statsY + index * barSpacing;
    const val1 = animal1[stat] || 0;
    const val2 = animal2[stat] || 0;
    const color = STAT_COLORS[stat];
    
    // Left bar (animal1) - grows right to left
    const bar1Width = (val1 / 100) * 200;
    const bar1X = width / 2 - 60 - bar1Width;
    
    ctx.fillStyle = '#2a2a3e';
    roundRect(ctx, width / 2 - 260, y, 200, barHeight, 4);
    ctx.fill();
    
    ctx.fillStyle = color;
    roundRect(ctx, bar1X, y, bar1Width, barHeight, 4);
    ctx.fill();
    
    // Left value
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(val1).toString(), width / 2 - 270, y + 13);
    
    // Center label
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(statLabels[index], width / 2, y + 13);
    
    // Right bar (animal2) - grows left to right
    const bar2Width = (val2 / 100) * 200;
    
    ctx.fillStyle = '#2a2a3e';
    roundRect(ctx, width / 2 + 60, y, 200, barHeight, 4);
    ctx.fill();
    
    ctx.fillStyle = color;
    roundRect(ctx, width / 2 + 60, y, bar2Width, barHeight, 4);
    ctx.fill();
    
    // Right value
    ctx.fillStyle = COLORS.textPrimary;
    ctx.textAlign = 'left';
    ctx.fillText(Math.round(val2).toString(), width / 2 + 270, y + 13);
    
    // Winner indicator
    if (Math.abs(val1 - val2) >= 10) {
      const winnerX = val1 > val2 ? width / 2 - 280 : width / 2 + 280;
      ctx.fillStyle = COLORS.primary;
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = val1 > val2 ? 'right' : 'left';
      ctx.fillText('●', winnerX, y + 13);
    }
  });
  
  // Branding
  await addBranding(ctx, width, height);
  
  // Save
  const slug1 = animal1.name.toLowerCase().replace(/\s+/g, '-');
  const slug2 = animal2.name.toLowerCase().replace(/\s+/g, '-');
  const filename = `matchup-${slug1}-vs-${slug2}-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created matchup image: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// RANKINGS IMAGE
// =============================================================================

/**
 * Generate a power rankings image
 */
export async function generateRankingsImage(rankedAnimals, title = 'POWER RANKINGS') {
  const width = 1200;
  const height = 800;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Background
  drawBackground(ctx, width, height);
  
  // Main card
  ctx.fillStyle = 'rgba(22, 22, 26, 0.95)';
  roundRect(ctx, 30, 30, width - 60, height - 60, 20);
  ctx.fill();
  
  // Title
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = 'bold 42px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(title, width / 2, 90);
  
  // Subtitle
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '18px Arial';
  ctx.fillText('Top 10 Most Powerful Animals', width / 2, 120);
  
  // Rankings list
  const startY = 170;
  const rowHeight = 58;
  
  for (let i = 0; i < Math.min(rankedAnimals.length, 10); i++) {
    const animal = rankedAnimals[i];
    const y = startY + i * rowHeight;
    const power = animal.powerScore || calculatePowerScore(animal);
    
    // Row background (alternating)
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(42, 42, 62, 0.3)';
      roundRect(ctx, 60, y - 5, width - 120, rowHeight - 8, 8);
      ctx.fill();
    }
    
    // Rank number with medal colors for top 3
    const rankColors = [COLORS.gold, COLORS.silver, COLORS.bronze];
    ctx.fillStyle = i < 3 ? rankColors[i] : COLORS.textSecondary;
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1}`, 100, y + 30);
    
    // Animal image (small)
    const animalImg = await getAnimalImage(`https://animalbattlestats.com${animal.image}`);
    if (animalImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(160, y + 22, 22, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(animalImg, 138, y, 44, 44);
      ctx.restore();
    }
    
    // Animal name
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(animal.name, 200, y + 30);
    
    // Power bar
    const barX = 500;
    const barWidth = 400;
    const barHeight = 20;
    
    ctx.fillStyle = '#2a2a3e';
    roundRect(ctx, barX, y + 12, barWidth, barHeight, 4);
    ctx.fill();
    
    const powerWidth = (power / 100) * barWidth;
    const barColor = power >= 70 ? COLORS.primary : power >= 50 ? COLORS.secondary : COLORS.stamina;
    ctx.fillStyle = barColor;
    roundRect(ctx, barX, y + 12, powerWidth, barHeight, 4);
    ctx.fill();
    
    // Power score
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(power)}`, width - 80, y + 30);
  }
  
  // Branding
  await addBranding(ctx, width, height);
  
  // Save
  const filename = `rankings-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created rankings image: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// FUN FACT IMAGE
// =============================================================================

/**
 * Generate a fun fact highlight image
 */
export async function generateFunFactImage(animal, factText = null, highlightStat = null) {
  const width = 1200;
  const height = 675;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Auto-detect highlight stat and generate fact if not provided
  if (!highlightStat || !factText) {
    const stats = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
    const highestStat = stats.reduce((best, stat) => 
      (animal[stat] > (animal[best] || 0)) ? stat : best
    , stats[0]);
    
    highlightStat = highlightStat || highestStat;
    const statValue = animal[highlightStat];
    
    // Generate fact text based on stat
    const factTemplates = {
      attack: [
        `The ${animal.name} boasts an impressive attack rating of ${Math.round(statValue)}/100, making it one of the most formidable offensive threats in the animal kingdom.`,
        `With ${Math.round(statValue)} attack power, the ${animal.name} can deliver devastating blows to its opponents.`
      ],
      defense: [
        `The ${animal.name} has exceptional defensive capabilities with a rating of ${Math.round(statValue)}/100.`,
        `At ${Math.round(statValue)} defense, the ${animal.name} can withstand significant damage.`
      ],
      agility: [
        `With an agility score of ${Math.round(statValue)}/100, the ${animal.name} is incredibly quick and nimble.`,
        `The ${animal.name}'s ${Math.round(statValue)} agility makes it difficult to catch or hit.`
      ],
      stamina: [
        `The ${animal.name} can outlast most opponents with its stamina rating of ${Math.round(statValue)}/100.`,
        `At ${Math.round(statValue)} stamina, the ${animal.name} excels in prolonged encounters.`
      ],
      intelligence: [
        `With an intelligence score of ${Math.round(statValue)}/100, the ${animal.name} is among the smartest creatures.`,
        `The ${animal.name}'s ${Math.round(statValue)} intelligence allows for strategic advantages.`
      ],
      special: [
        `The ${animal.name} has unique abilities reflected in its ${Math.round(statValue)}/100 special rating.`,
        `At ${Math.round(statValue)} special, the ${animal.name} possesses extraordinary capabilities.`
      ]
    };
    
    const templates = factTemplates[highlightStat];
    factText = factText || templates[Math.floor(Math.random() * templates.length)];
  }
  
  // Background
  drawBackground(ctx, width, height);
  
  // Main card
  ctx.fillStyle = 'rgba(22, 22, 26, 0.9)';
  roundRect(ctx, 30, 30, width - 60, height - 60, 20);
  ctx.fill();
  
  // "DID YOU KNOW?" header
  ctx.fillStyle = COLORS.primary;
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('STATISTICAL INSIGHT', width / 2, 80);
  
  // Animal image (larger, left side)
  const animalImg = await getAnimalImage(`https://animalbattlestats.com${animal.image}`);
  if (animalImg) {
    const imgX = 200;
    const imgY = height / 2 + 30;
    const imgRadius = 130;
    
    ctx.save();
    ctx.beginPath();
    ctx.arc(imgX, imgY, imgRadius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(animalImg, imgX - imgRadius, imgY - imgRadius, imgRadius * 2, imgRadius * 2);
    ctx.restore();
    
    ctx.beginPath();
    ctx.arc(imgX, imgY, imgRadius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = highlightStat ? STAT_COLORS[highlightStat] : COLORS.primary;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  
  // Animal name
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = 'bold 36px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(animal.name.toUpperCase(), 380, 150);
  
  // Fact text (word wrap)
  ctx.fillStyle = COLORS.textSecondary;
  ctx.font = '22px Arial';
  const maxWidth = 700;
  const words = factText.split(' ');
  let line = '';
  let y = 200;
  
  for (const word of words) {
    const testLine = line + word + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line !== '') {
      ctx.fillText(line, 380, y);
      line = word + ' ';
      y += 32;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, 380, y);
  
  // Highlight stat if provided
  if (highlightStat && animal[highlightStat]) {
    const statValue = animal[highlightStat];
    const statY = 380;
    
    // Big stat display
    ctx.fillStyle = STAT_COLORS[highlightStat];
    ctx.font = 'bold 72px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(Math.round(statValue).toString(), 380, statY + 60);
    
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = 'bold 24px Arial';
    ctx.fillText(`/ 100 ${highlightStat.toUpperCase()}`, 500, statY + 60);
    
    // Mini stat bar
    ctx.fillStyle = '#2a2a3e';
    roundRect(ctx, 380, statY + 80, 500, 16, 4);
    ctx.fill();
    
    ctx.fillStyle = STAT_COLORS[highlightStat];
    roundRect(ctx, 380, statY + 80, (statValue / 100) * 500, 16, 4);
    ctx.fill();
  }
  
  // Power score in corner
  const powerScore = calculatePowerScore(animal);
  drawPowerScore(ctx, width - 130, height - 130, 60, powerScore);
  
  // Branding
  await addBranding(ctx, width, height);
  
  // Save
  const filename = `funfact-${animal.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created fun fact image: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Calculate power score
 */
function calculatePowerScore(animal) {
  const { attack = 0, defense = 0, agility = 0, stamina = 0, intelligence = 0, special = 0 } = animal;
  return Math.round(
    (attack * 1.2 + defense * 1.0 + agility * 1.0 + stamina * 0.9 + intelligence * 0.9 + special * 1.0) / 6
  );
}

/**
 * Get tier based on power score
 */
function getTier(powerScore) {
  if (powerScore >= 85) return { label: 'S-TIER', color: COLORS.gold };
  if (powerScore >= 75) return { label: 'A-TIER', color: COLORS.primary };
  if (powerScore >= 60) return { label: 'B-TIER', color: COLORS.secondary };
  if (powerScore >= 45) return { label: 'C-TIER', color: COLORS.stamina };
  return { label: 'D-TIER', color: COLORS.textMuted };
}

export default {
  generateSpotlightImage,
  generateMatchupImage,
  generateRankingsImage,
  generateFunFactImage
};
