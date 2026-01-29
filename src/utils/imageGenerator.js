/**
 * ABS Trading Card Image Generator
 * Creates premium trading card style images for Animal Battle Stats
 * 
 * Inspired by collectible card games - featuring:
 * - Metallic borders and holographic effects
 * - Power ratings with star tiers
 * - Stat bars with glow effects
 * - Professional card game aesthetics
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

// =============================================================================
// COLOR PALETTE - Trading Card Theme
// =============================================================================
const COLORS = {
  // Card structure
  cardBorder: '#1a1a2e',
  cardInner: '#0d0d1a',
  cardBackground: '#12121f',
  
  // Metallic effects
  goldPrimary: '#ffd700',
  goldDark: '#b8860b',
  goldLight: '#ffec8b',
  silverPrimary: '#c0c0c0',
  silverDark: '#808080',
  silverLight: '#e8e8e8',
  bronzePrimary: '#cd7f32',
  bronzeDark: '#8b4513',
  bronzeLight: '#daa520',
  
  // Rarity colors
  common: '#9ca3af',
  uncommon: '#22c55e',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#f59e0b',
  mythic: '#ef4444',
  
  // Stat colors (vibrant for card style)
  attack: '#ff4757',
  defense: '#3742fa',
  agility: '#2ed573',
  stamina: '#ffa502',
  intelligence: '#a55eea',
  special: '#ff6b81',
  
  // Text
  textWhite: '#ffffff',
  textLight: '#e5e7eb',
  textMuted: '#9ca3af',
  textDark: '#1f2937',
  
  // Accents
  accentCyan: '#00d4ff',
  accentPink: '#ff00ff',
  accentGreen: '#00ff88',
  
  // Tier badge colors
  tierS: '#ff4444',
  tierA: '#ff8800',
  tierB: '#ffcc00',
  tierC: '#44ff44',
  tierD: '#4488ff'
};

// Stat color mapping
const STAT_COLORS = {
  attack: { main: '#ff4757', glow: '#ff6b7a', dark: '#cc3a47' },
  defense: { main: '#3742fa', glow: '#5a63fb', dark: '#2c35c8' },
  agility: { main: '#2ed573', glow: '#58de8f', dark: '#25aa5c' },
  stamina: { main: '#ffa502', glow: '#ffb733', dark: '#cc8402' },
  intelligence: { main: '#a55eea', glow: '#b77eee', dark: '#844bbb' },
  special: { main: '#ff6b81', glow: '#ff8fa0', dark: '#cc5667' }
};

// =============================================================================
// ASSET LOADING
// =============================================================================

let cachedLogo = null;
async function getLogo() {
  if (cachedLogo) return cachedLogo;
  
  const logoPath = path.join(ASSETS_DIR, 'logo.png');
  if (fs.existsSync(logoPath)) {
    cachedLogo = await loadImage(logoPath);
    return cachedLogo;
  }
  
  try {
    const response = await fetch('https://animalbattlestats.com/images/logo.png');
    const buffer = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(logoPath, buffer);
    cachedLogo = await loadImage(buffer);
    return cachedLogo;
  } catch {
    return null;
  }
}

async function getAnimalImage(imageUrl) {
  try {
    const fullUrl = imageUrl.startsWith('http') ? imageUrl : `https://animalbattlestats.com${imageUrl}`;
    const response = await fetch(fullUrl);
    if (!response.ok) throw new Error('Image not found');
    const buffer = Buffer.from(await response.arrayBuffer());
    return await loadImage(buffer);
  } catch (error) {
    console.log(`[ImageGen] Could not load image: ${imageUrl}`);
    return null;
  }
}

// =============================================================================
// DRAWING UTILITIES
// =============================================================================

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
}

// =============================================================================
// CARD FRAME DRAWING
// =============================================================================

/**
 * Draw metallic card border with gradient effect
 */
function drawCardFrame(ctx, x, y, w, h, rarity = 'common') {
  const borderWidth = 8;
  const innerBorder = 3;
  
  // Get rarity colors
  const rarityColors = {
    common: { outer: '#4a4a5a', inner: '#6a6a7a', glow: null },
    uncommon: { outer: '#1a5a2a', inner: '#2a8a4a', glow: '#22c55e' },
    rare: { outer: '#1a3a6a', inner: '#2a5a9a', glow: '#3b82f6' },
    epic: { outer: '#4a2a6a', inner: '#6a4a8a', glow: '#a855f7' },
    legendary: { outer: '#6a4a1a', inner: '#9a6a2a', glow: '#f59e0b' },
    mythic: { outer: '#6a1a1a', inner: '#9a2a2a', glow: '#ef4444' }
  };
  
  const colors = rarityColors[rarity] || rarityColors.common;
  
  // Outer glow for rare+ cards
  if (colors.glow) {
    ctx.shadowColor = colors.glow;
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  
  // Outer metallic border
  const outerGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  outerGrad.addColorStop(0, colors.inner);
  outerGrad.addColorStop(0.3, colors.outer);
  outerGrad.addColorStop(0.5, colors.inner);
  outerGrad.addColorStop(0.7, colors.outer);
  outerGrad.addColorStop(1, colors.inner);
  
  ctx.fillStyle = outerGrad;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  
  ctx.shadowBlur = 0;
  
  // Inner dark border
  ctx.fillStyle = COLORS.cardBorder;
  roundRect(ctx, x + borderWidth, y + borderWidth, w - borderWidth * 2, h - borderWidth * 2, 12);
  ctx.fill();
  
  // Inner card background
  const innerGrad = ctx.createLinearGradient(x, y, x, y + h);
  innerGrad.addColorStop(0, '#1a1a2e');
  innerGrad.addColorStop(0.5, '#0f0f1a');
  innerGrad.addColorStop(1, '#1a1a2e');
  
  ctx.fillStyle = innerGrad;
  roundRect(ctx, x + borderWidth + innerBorder, y + borderWidth + innerBorder, 
            w - (borderWidth + innerBorder) * 2, h - (borderWidth + innerBorder) * 2, 10);
  ctx.fill();
}

/**
 * Draw holographic background effect
 */
function drawHolographicBg(ctx, x, y, w, h) {
  // Diagonal shimmer lines
  ctx.save();
  ctx.globalAlpha = 0.03;
  
  for (let i = -h; i < w + h; i += 20) {
    const grad = ctx.createLinearGradient(x + i, y, x + i + 50, y + h);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(0.3, COLORS.accentCyan);
    grad.addColorStop(0.5, COLORS.accentPink);
    grad.addColorStop(0.7, COLORS.accentCyan);
    grad.addColorStop(1, 'transparent');
    
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
  }
  
  ctx.restore();
}

// =============================================================================
// STAT BAR DRAWING
// =============================================================================

/**
 * Draw a stat bar with glow effect (trading card style)
 */
function drawStatBar(ctx, x, y, w, h, value, statKey, showLabel = true, compact = false) {
  const colors = STAT_COLORS[statKey] || STAT_COLORS.attack;
  const percentage = Math.min(value / 100, 1);
  
  // Stat label
  if (showLabel && !compact) {
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(statKey.slice(0, 3).toUpperCase(), x - 8, y + h / 2 + 4);
  }
  
  // Background bar
  ctx.fillStyle = '#1a1a2e';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  
  // Filled portion with gradient
  if (percentage > 0) {
    const fillWidth = Math.max(w * percentage, h);
    
    // Glow effect for high stats
    if (value >= 80) {
      ctx.shadowColor = colors.glow;
      ctx.shadowBlur = 8;
    }
    
    const grad = ctx.createLinearGradient(x, y, x + fillWidth, y);
    grad.addColorStop(0, colors.dark);
    grad.addColorStop(0.5, colors.main);
    grad.addColorStop(1, colors.glow);
    
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, fillWidth, h, h / 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
    
    // Shine effect
    ctx.save();
    ctx.globalAlpha = 0.3;
    const shineGrad = ctx.createLinearGradient(x, y, x, y + h);
    shineGrad.addColorStop(0, '#ffffff');
    shineGrad.addColorStop(0.5, 'transparent');
    ctx.fillStyle = shineGrad;
    roundRect(ctx, x, y, fillWidth, h / 2, h / 4);
    ctx.fill();
    ctx.restore();
  }
  
  // Value text
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = compact ? 'bold 10px Arial' : 'bold 12px Arial';
  ctx.textAlign = 'right';
  ctx.fillText(Math.round(value).toString(), x + w + (compact ? 18 : 25), y + h / 2 + 4);
}

/**
 * Draw stats panel (like the reference card)
 */
function drawStatsPanel(ctx, x, y, w, animal, compact = false) {
  const stats = [
    { key: 'attack', label: 'ATK', icon: '⚔️' },
    { key: 'defense', label: 'DEF', icon: '🛡️' },
    { key: 'agility', label: 'AGI', icon: '💨' },
    { key: 'stamina', label: 'STA', icon: '❤️' },
    { key: 'intelligence', label: 'INT', icon: '🧠' },
    { key: 'special', label: 'SPL', icon: '✨' }
  ];
  
  const barHeight = compact ? 10 : 14;
  const spacing = compact ? 18 : 26;
  const barWidth = w - (compact ? 50 : 80);
  
  // Stats header
  if (!compact) {
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('STATS', x, y - 8);
  }
  
  stats.forEach((stat, i) => {
    const statY = y + i * spacing;
    const value = animal[stat.key] || 0;
    
    drawStatBar(ctx, x + (compact ? 30 : 45), statY, barWidth, barHeight, value, stat.key, true, compact);
  });
}

// =============================================================================
// POWER SCORE DISPLAY
// =============================================================================

/**
 * Draw the large power score display
 */
function drawPowerScore(ctx, x, y, size, score) {
  // Outer ring
  const ringWidth = size * 0.12;
  
  // Background circle
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0a14';
  ctx.fill();
  ctx.strokeStyle = '#2a2a3e';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Determine color based on score
  let ringColor, glowColor;
  if (score >= 80) {
    ringColor = COLORS.tierS;
    glowColor = '#ff6666';
  } else if (score >= 65) {
    ringColor = COLORS.tierA;
    glowColor = '#ffaa44';
  } else if (score >= 50) {
    ringColor = COLORS.tierB;
    glowColor = '#ffdd44';
  } else if (score >= 35) {
    ringColor = COLORS.tierC;
    glowColor = '#66ff66';
  } else {
    ringColor = COLORS.tierD;
    glowColor = '#66aaff';
  }
  
  // Glow effect
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 15;
  
  // Progress arc
  const progress = score / 100;
  ctx.beginPath();
  ctx.arc(x, y, size - ringWidth / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = ringWidth;
  ctx.lineCap = 'round';
  ctx.stroke();
  
  ctx.shadowBlur = 0;
  
  // Inner gradient
  const innerGrad = ctx.createRadialGradient(x, y - size * 0.3, 0, x, y, size * 0.7);
  innerGrad.addColorStop(0, '#1a1a2e');
  innerGrad.addColorStop(1, '#0a0a14');
  ctx.beginPath();
  ctx.arc(x, y, size - ringWidth - 4, 0, Math.PI * 2);
  ctx.fillStyle = innerGrad;
  ctx.fill();
  
  // Power number
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = `bold ${size * 0.7}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(Math.round(score).toString(), x, y - size * 0.08);
  
  // "POWER" label
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = `bold ${size * 0.2}px Arial`;
  ctx.fillText('POWER', x, y + size * 0.35);
}

// =============================================================================
// STAR RATING
// =============================================================================

/**
 * Draw star rating (tier indicator)
 */
function drawStarRating(ctx, x, y, stars, maxStars = 5, size = 18) {
  const spacing = size * 1.3;
  const totalWidth = spacing * maxStars;
  const startX = x - totalWidth / 2 + size / 2;
  
  for (let i = 0; i < maxStars; i++) {
    const starX = startX + i * spacing;
    const filled = i < stars;
    
    if (filled) {
      ctx.shadowColor = COLORS.goldPrimary;
      ctx.shadowBlur = 8;
    }
    
    drawStar(ctx, starX, y, size, filled);
    ctx.shadowBlur = 0;
  }
}

function drawStar(ctx, x, y, size, filled) {
  const spikes = 5;
  const outerRadius = size / 2;
  const innerRadius = size / 4;
  
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI / spikes) - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  
  if (filled) {
    const grad = ctx.createLinearGradient(x, y - outerRadius, x, y + outerRadius);
    grad.addColorStop(0, COLORS.goldLight);
    grad.addColorStop(0.5, COLORS.goldPrimary);
    grad.addColorStop(1, COLORS.goldDark);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = COLORS.goldDark;
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2a2a3e';
    ctx.fill();
    ctx.strokeStyle = '#3a3a4e';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

// =============================================================================
// TIER BADGE
// =============================================================================

function getTierInfo(powerScore) {
  if (powerScore >= 80) return { tier: 'S', stars: 5, color: COLORS.tierS, rarity: 'mythic', label: 'MYTHIC' };
  if (powerScore >= 65) return { tier: 'A', stars: 4, color: COLORS.tierA, rarity: 'legendary', label: 'LEGENDARY' };
  if (powerScore >= 50) return { tier: 'B', stars: 3, color: COLORS.tierB, rarity: 'epic', label: 'EPIC' };
  if (powerScore >= 35) return { tier: 'C', stars: 2, color: COLORS.tierC, rarity: 'rare', label: 'RARE' };
  return { tier: 'D', stars: 1, color: COLORS.tierD, rarity: 'common', label: 'COMMON' };
}

function drawTierBadge(ctx, x, y, tierInfo) {
  const badgeWidth = 80;
  const badgeHeight = 26;
  
  // Badge background
  const grad = ctx.createLinearGradient(x - badgeWidth / 2, y, x + badgeWidth / 2, y);
  grad.addColorStop(0, tierInfo.color);
  grad.addColorStop(0.5, adjustColor(tierInfo.color, 40));
  grad.addColorStop(1, tierInfo.color);
  
  ctx.shadowColor = tierInfo.color;
  ctx.shadowBlur = 10;
  
  roundRect(ctx, x - badgeWidth / 2, y - badgeHeight / 2, badgeWidth, badgeHeight, badgeHeight / 2);
  ctx.fillStyle = grad;
  ctx.fill();
  
  ctx.shadowBlur = 0;
  
  // Tier text
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${tierInfo.tier}-TIER`, x, y + 1);
}

function adjustColor(color, amount) {
  const hex = color.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(hex.slice(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(hex.slice(2, 4), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(hex.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

// =============================================================================
// ABILITY BOX
// =============================================================================

function drawAbilityBox(ctx, x, y, w, h, animal) {
  // Box background
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = 'rgba(10, 10, 20, 0.8)';
  ctx.fill();
  ctx.strokeStyle = '#3a3a4e';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Header
  const headerHeight = 24;
  roundRect(ctx, x, y, w, headerHeight, 8);
  ctx.fillStyle = '#2a2a3e';
  ctx.fill();
  
  // Fix corners
  ctx.fillRect(x, y + headerHeight - 8, w, 8);
  
  // Class name
  ctx.fillStyle = COLORS.accentCyan;
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'center';
  ctx.fillText((animal.class || 'FIGHTER').toUpperCase(), x + w / 2, y + 16);
  
  // Description
  ctx.fillStyle = COLORS.textLight;
  ctx.font = '11px Arial';
  ctx.textAlign = 'left';
  
  const desc = animal.description || getDefaultDescription(animal);
  const words = desc.split(' ');
  let line = '';
  let lineY = y + headerHeight + 18;
  const maxWidth = w - 16;
  const lineHeight = 14;
  
  for (const word of words) {
    const testLine = line + word + ' ';
    if (ctx.measureText(testLine).width > maxWidth && line !== '') {
      ctx.fillText(line.trim(), x + 8, lineY);
      line = word + ' ';
      lineY += lineHeight;
      if (lineY > y + h - 10) break;
    } else {
      line = testLine;
    }
  }
  if (lineY <= y + h - 10) {
    ctx.fillText(line.trim(), x + 8, lineY);
  }
}

function getDefaultDescription(animal) {
  const power = calculatePowerScore(animal);
  const highStat = getHighestStat(animal);
  
  if (power >= 70) {
    return `A formidable predator with exceptional ${highStat.key}. One of the most powerful creatures in the animal kingdom.`;
  } else if (power >= 50) {
    return `A capable fighter specializing in ${highStat.key}. Known for its ${animal.class || 'balanced'} approach to combat.`;
  } else {
    return `Relies on ${highStat.key} as its primary advantage. Adapts well to various situations.`;
  }
}

function getHighestStat(animal) {
  const stats = ['attack', 'defense', 'agility', 'stamina', 'intelligence', 'special'];
  return stats.reduce((best, key) => {
    const value = animal[key] || 0;
    return value > best.value ? { key, value } : best;
  }, { key: 'attack', value: 0 });
}

// =============================================================================
// BRANDING
// =============================================================================

async function drawBranding(ctx, x, y, w) {
  const logo = await getLogo();
  
  // ABS Logo
  if (logo) {
    const logoSize = 32;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(logo, x + w - logoSize - 10, y + 5, logoSize, logoSize);
    ctx.globalAlpha = 1;
  }
  
  // URL
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '10px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('animalbattlestats.com', x + 10, y + 25);
}

// =============================================================================
// CALCULATE POWER SCORE
// =============================================================================

function calculatePowerScore(animal) {
  const weights = {
    attack: 1.2,
    defense: 1.0,
    agility: 1.0,
    stamina: 0.9,
    intelligence: 0.9,
    special: 1.0
  };
  
  let total = 0;
  let weightSum = 0;
  
  for (const [stat, weight] of Object.entries(weights)) {
    total += (animal[stat] || 0) * weight;
    weightSum += weight;
  }
  
  return Math.round(total / weightSum);
}

// =============================================================================
// SPOTLIGHT TRADING CARD
// =============================================================================

/**
 * Generate a single animal trading card (spotlight)
 */
export async function generateSpotlightImage(animal) {
  // Card dimensions (trading card ratio ~2.5:3.5)
  const width = 800;
  const height = 1120;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  const power = calculatePowerScore(animal);
  const tierInfo = getTierInfo(power);
  const padding = 16;
  
  // === BACKGROUND ===
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0a0a14');
  bgGrad.addColorStop(0.5, '#12121f');
  bgGrad.addColorStop(1, '#0a0a14');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);
  
  // === CARD FRAME ===
  drawCardFrame(ctx, padding, padding, width - padding * 2, height - padding * 2, tierInfo.rarity);
  
  // Holographic effect for rare+ cards
  if (tierInfo.stars >= 3) {
    drawHolographicBg(ctx, padding + 12, padding + 12, width - padding * 2 - 24, height - padding * 2 - 24);
  }
  
  // === TOP SECTION - STARS & RARITY ===
  const topY = 50;
  
  // Star rating
  drawStarRating(ctx, width / 2, topY, tierInfo.stars, 5, 20);
  
  // Rarity label
  ctx.fillStyle = tierInfo.color;
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(tierInfo.label, width / 2, topY + 28);
  
  // Card number (simulated)
  const cardNum = Math.abs(animal.name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 999) + 1;
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '10px Arial';
  ctx.textAlign = 'right';
  ctx.fillText(`#${cardNum.toString().padStart(3, '0')}/999`, width - 40, topY + 5);
  
  // === ANIMAL IMAGE SECTION ===
  const imgY = 90;
  const imgHeight = 340;
  const imgPadding = 40;
  
  // Image frame background
  roundRect(ctx, imgPadding, imgY, width - imgPadding * 2, imgHeight, 12);
  ctx.fillStyle = '#0a0a14';
  ctx.fill();
  ctx.strokeStyle = tierInfo.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Animal image
  const animalImg = await getAnimalImage(animal.image);
  if (animalImg) {
    ctx.save();
    roundRect(ctx, imgPadding + 4, imgY + 4, width - imgPadding * 2 - 8, imgHeight - 8, 10);
    ctx.clip();
    
    // Scale and center image
    const imgAspect = animalImg.width / animalImg.height;
    const frameAspect = (width - imgPadding * 2 - 8) / (imgHeight - 8);
    let drawW, drawH, drawX, drawY;
    
    if (imgAspect > frameAspect) {
      drawH = imgHeight - 8;
      drawW = drawH * imgAspect;
      drawX = imgPadding + 4 + (width - imgPadding * 2 - 8 - drawW) / 2;
      drawY = imgY + 4;
    } else {
      drawW = width - imgPadding * 2 - 8;
      drawH = drawW / imgAspect;
      drawX = imgPadding + 4;
      drawY = imgY + 4 + (imgHeight - 8 - drawH) / 2;
    }
    
    ctx.drawImage(animalImg, drawX, drawY, drawW, drawH);
    ctx.restore();
    
    // Gradient overlay at bottom
    const overlayGrad = ctx.createLinearGradient(0, imgY + imgHeight - 100, 0, imgY + imgHeight);
    overlayGrad.addColorStop(0, 'transparent');
    overlayGrad.addColorStop(1, 'rgba(10, 10, 20, 0.9)');
    ctx.fillStyle = overlayGrad;
    ctx.fillRect(imgPadding + 4, imgY + imgHeight - 100, width - imgPadding * 2 - 8, 100);
  }
  
  // === NAME PLATE ===
  const nameY = imgY + imgHeight - 55;
  
  // Name background
  roundRect(ctx, 60, nameY, width - 120, 50, 8);
  const nameBgGrad = ctx.createLinearGradient(60, nameY, width - 60, nameY);
  nameBgGrad.addColorStop(0, 'rgba(20, 20, 35, 0.95)');
  nameBgGrad.addColorStop(0.5, 'rgba(30, 30, 50, 0.95)');
  nameBgGrad.addColorStop(1, 'rgba(20, 20, 35, 0.95)');
  ctx.fillStyle = nameBgGrad;
  ctx.fill();
  ctx.strokeStyle = tierInfo.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Animal name
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(animal.name.toUpperCase(), width / 2, nameY + 33);
  
  // Scientific name
  if (animal.scientific_name) {
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = 'italic 12px Arial';
    ctx.fillText(animal.scientific_name, width / 2, nameY + 48);
  }
  
  // === POWER SCORE (right side) ===
  const powerX = width - 100;
  const powerY = imgY + imgHeight + 80;
  drawPowerScore(ctx, powerX, powerY, 55, power);
  
  // Tier badge below power
  drawTierBadge(ctx, powerX, powerY + 80, tierInfo);
  
  // === STATS PANEL (left side) ===
  const statsX = 50;
  const statsY = imgY + imgHeight + 30;
  
  // Stats header
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('COMBAT STATS', statsX, statsY);
  
  // Divider line
  ctx.strokeStyle = '#3a3a4e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(statsX, statsY + 8);
  ctx.lineTo(statsX + 200, statsY + 8);
  ctx.stroke();
  
  drawStatsPanel(ctx, statsX, statsY + 22, 220, animal);
  
  // === ABILITY BOX ===
  const abilityY = statsY + 185;
  drawAbilityBox(ctx, 40, abilityY, width - 80, 100, animal);
  
  // === BOTTOM BRANDING ===
  await drawBranding(ctx, 40, height - 60, width - 80);
  
  // === SAVE ===
  const filename = `card-${animal.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created trading card: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// MATCHUP BATTLE CARD
// =============================================================================

/**
 * Generate a VS matchup battle card
 */
export async function generateMatchupImage(animal1, animal2) {
  const width = 1200;
  const height = 800;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  const power1 = calculatePowerScore(animal1);
  const power2 = calculatePowerScore(animal2);
  const tier1 = getTierInfo(power1);
  const tier2 = getTierInfo(power2);
  
  // === BACKGROUND ===
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0a0814');
  bgGrad.addColorStop(0.5, '#14101f');
  bgGrad.addColorStop(1, '#0a0814');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);
  
  // Dramatic diagonal split
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = tier1.color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width / 2 + 100, 0);
  ctx.lineTo(width / 2 - 100, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  
  ctx.fillStyle = tier2.color;
  ctx.beginPath();
  ctx.moveTo(width / 2 + 100, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, height);
  ctx.lineTo(width / 2 - 100, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  
  // === CARD FRAME ===
  const padding = 20;
  drawCardFrame(ctx, padding, padding, width - padding * 2, height - padding * 2, 'epic');
  
  // === VS EMBLEM (center) ===
  const vsX = width / 2;
  const vsY = height / 2 - 20;
  
  // VS circle background
  ctx.beginPath();
  ctx.arc(vsX, vsY, 55, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0a14';
  ctx.fill();
  
  // VS ring
  ctx.beginPath();
  ctx.arc(vsX, vsY, 50, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.tierS;
  ctx.lineWidth = 6;
  ctx.shadowColor = COLORS.tierS;
  ctx.shadowBlur = 20;
  ctx.stroke();
  ctx.shadowBlur = 0;
  
  // VS text
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = 'bold 36px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VS', vsX, vsY);
  
  // === COMBATANT CARDS ===
  const cardWidth = 420;
  const cardHeight = 600;
  const cardY = 80;
  
  // Draw both combatant mini-cards
  const combatants = [
    { animal: animal1, power: power1, tier: tier1, x: 60 },
    { animal: animal2, power: power2, tier: tier2, x: width - cardWidth - 60 }
  ];
  
  for (const { animal, power, tier, x } of combatants) {
    // Mini card frame
    drawCardFrame(ctx, x, cardY, cardWidth, cardHeight, tier.rarity);
    
    // Holographic for rare+
    if (tier.stars >= 3) {
      drawHolographicBg(ctx, x + 12, cardY + 12, cardWidth - 24, cardHeight - 24);
    }
    
    // Stars
    drawStarRating(ctx, x + cardWidth / 2, cardY + 35, tier.stars, 5, 16);
    
    // Image area
    const imgY = cardY + 55;
    const imgHeight = 220;
    roundRect(ctx, x + 20, imgY, cardWidth - 40, imgHeight, 10);
    ctx.fillStyle = '#0a0a14';
    ctx.fill();
    
    const animalImg = await getAnimalImage(animal.image);
    if (animalImg) {
      ctx.save();
      roundRect(ctx, x + 24, imgY + 4, cardWidth - 48, imgHeight - 8, 8);
      ctx.clip();
      
      const imgAspect = animalImg.width / animalImg.height;
      const frameW = cardWidth - 48;
      const frameH = imgHeight - 8;
      let dw, dh;
      if (imgAspect > frameW / frameH) {
        dh = frameH;
        dw = dh * imgAspect;
      } else {
        dw = frameW;
        dh = dw / imgAspect;
      }
      ctx.drawImage(animalImg, x + 24 + (frameW - dw) / 2, imgY + 4 + (frameH - dh) / 2, dw, dh);
      ctx.restore();
    }
    
    // Name plate
    const nameY = imgY + imgHeight + 10;
    ctx.fillStyle = COLORS.textWhite;
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(animal.name.toUpperCase(), x + cardWidth / 2, nameY + 20);
    
    // Power score
    const powerY = nameY + 50;
    drawPowerScore(ctx, x + cardWidth / 2, powerY + 45, 40, power);
    
    // Tier badge
    drawTierBadge(ctx, x + cardWidth / 2, powerY + 110, tier);
    
    // Stats (compact)
    const statsY = powerY + 140;
    drawStatsPanel(ctx, x + 40, statsY, cardWidth - 80, animal, true);
  }
  
  // === BATTLE TITLE ===
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = 'bold 20px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('⚔️  BATTLE CARD  ⚔️', width / 2, 55);
  
  // === WINNER PREDICTION ===
  const winnerY = height - 70;
  const diff = Math.abs(power1 - power2);
  let prediction;
  if (diff < 5) prediction = "EVENLY MATCHED!";
  else if (power1 > power2) prediction = `${animal1.name.toUpperCase()} FAVORED`;
  else prediction = `${animal2.name.toUpperCase()} FAVORED`;
  
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = 'bold 14px Arial';
  ctx.fillText(prediction, width / 2, winnerY);
  
  // === BRANDING ===
  await drawBranding(ctx, 40, height - 55, width - 80);
  
  // === SAVE ===
  const slug1 = animal1.name.toLowerCase().replace(/\s+/g, '-');
  const slug2 = animal2.name.toLowerCase().replace(/\s+/g, '-');
  const filename = `battle-${slug1}-vs-${slug2}-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created battle card: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// RANKINGS LEADERBOARD CARD
// =============================================================================

/**
 * Generate a power rankings leaderboard image
 */
export async function generateRankingsImage(rankedAnimals, title = 'POWER RANKINGS') {
  const width = 900;
  const height = 1200;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // === BACKGROUND ===
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0a0814');
  bgGrad.addColorStop(0.5, '#10101a');
  bgGrad.addColorStop(1, '#0a0814');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);
  
  // === CARD FRAME ===
  drawCardFrame(ctx, 16, 16, width - 32, height - 32, 'legendary');
  
  // === HEADER ===
  // Crown icon area
  ctx.fillStyle = COLORS.goldPrimary;
  ctx.font = '48px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('👑', width / 2, 75);
  
  // Title
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = 'bold 36px Arial';
  ctx.fillText(title, width / 2, 125);
  
  // Subtitle
  ctx.fillStyle = COLORS.goldPrimary;
  ctx.font = '16px Arial';
  ctx.fillText('TOP 10 MOST POWERFUL ANIMALS', width / 2, 155);
  
  // Decorative line
  const lineGrad = ctx.createLinearGradient(100, 170, width - 100, 170);
  lineGrad.addColorStop(0, 'transparent');
  lineGrad.addColorStop(0.2, COLORS.goldPrimary);
  lineGrad.addColorStop(0.5, COLORS.goldLight);
  lineGrad.addColorStop(0.8, COLORS.goldPrimary);
  lineGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(100, 175);
  ctx.lineTo(width - 100, 175);
  ctx.stroke();
  
  // === RANKINGS LIST ===
  const startY = 210;
  const rowHeight = 90;
  const medalColors = [COLORS.goldPrimary, COLORS.silverPrimary, COLORS.bronzePrimary];
  
  for (let i = 0; i < Math.min(rankedAnimals.length, 10); i++) {
    const animal = rankedAnimals[i];
    const y = startY + i * rowHeight;
    const power = animal.powerScore || calculatePowerScore(animal);
    const tier = getTierInfo(power);
    
    // Row background
    roundRect(ctx, 50, y, width - 100, rowHeight - 10, 12);
    const rowGrad = ctx.createLinearGradient(50, y, width - 50, y);
    rowGrad.addColorStop(0, i < 3 ? `${medalColors[i]}15` : '#1a1a2e40');
    rowGrad.addColorStop(1, '#0a0a1440');
    ctx.fillStyle = rowGrad;
    ctx.fill();
    
    // Border for top 3
    if (i < 3) {
      ctx.strokeStyle = medalColors[i];
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    
    // Rank number with medal effect
    const rankX = 90;
    const rankY = y + rowHeight / 2;
    
    if (i < 3) {
      // Medal circle
      ctx.beginPath();
      ctx.arc(rankX, rankY - 5, 25, 0, Math.PI * 2);
      const medalGrad = ctx.createRadialGradient(rankX, rankY - 15, 0, rankX, rankY - 5, 25);
      medalGrad.addColorStop(0, adjustColor(medalColors[i], 60));
      medalGrad.addColorStop(0.7, medalColors[i]);
      medalGrad.addColorStop(1, adjustColor(medalColors[i], -40));
      ctx.fillStyle = medalGrad;
      ctx.shadowColor = medalColors[i];
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
      
      ctx.fillStyle = '#000';
      ctx.font = 'bold 20px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}`, rankX, rankY - 5);
    } else {
      ctx.fillStyle = COLORS.textMuted;
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}`, rankX, rankY - 5);
    }
    
    // Animal image
    const imgX = 140;
    const imgSize = 55;
    const animalImg = await getAnimalImage(animal.image);
    if (animalImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(imgX + imgSize / 2, rankY - 5, imgSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(animalImg, imgX, rankY - 5 - imgSize / 2, imgSize, imgSize);
      ctx.restore();
      
      // Image border
      ctx.beginPath();
      ctx.arc(imgX + imgSize / 2, rankY - 5, imgSize / 2 + 2, 0, Math.PI * 2);
      ctx.strokeStyle = tier.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    
    // Animal name
    ctx.fillStyle = COLORS.textWhite;
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(animal.name, 210, rankY - 15);
    
    // Tier badge (small)
    ctx.fillStyle = tier.color;
    ctx.font = 'bold 10px Arial';
    const tierBadgeText = `${tier.tier}-TIER`;
    const tierBadgeWidth = ctx.measureText(tierBadgeText).width + 12;
    roundRect(ctx, 210, rankY, tierBadgeWidth, 18, 9);
    ctx.fillStyle = `${tier.color}30`;
    ctx.fill();
    ctx.strokeStyle = tier.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = tier.color;
    ctx.textAlign = 'center';
    ctx.fillText(tierBadgeText, 210 + tierBadgeWidth / 2, rankY + 12);
    
    // Power bar
    const barX = 350;
    const barWidth = 350;
    const barHeight = 20;
    
    // Bar background
    roundRect(ctx, barX, rankY - 15, barWidth, barHeight, barHeight / 2);
    ctx.fillStyle = '#1a1a2e';
    ctx.fill();
    
    // Filled bar
    const fillWidth = (power / 100) * barWidth;
    const barGrad = ctx.createLinearGradient(barX, 0, barX + fillWidth, 0);
    barGrad.addColorStop(0, adjustColor(tier.color, -30));
    barGrad.addColorStop(0.5, tier.color);
    barGrad.addColorStop(1, adjustColor(tier.color, 30));
    
    ctx.shadowColor = tier.color;
    ctx.shadowBlur = 8;
    roundRect(ctx, barX, rankY - 15, fillWidth, barHeight, barHeight / 2);
    ctx.fillStyle = barGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // Power score
    ctx.fillStyle = COLORS.textWhite;
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(power)}`, width - 70, rankY - 5);
  }
  
  // === BRANDING ===
  await drawBranding(ctx, 40, height - 60, width - 80);
  
  // === SAVE ===
  const filename = `rankings-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created rankings card: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// FUN FACT HIGHLIGHT CARD
// =============================================================================

/**
 * Generate a fun fact/stat highlight card
 */
export async function generateFunFactImage(animal, factText = null, highlightStat = null) {
  const width = 900;
  const height = 900;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  const power = calculatePowerScore(animal);
  const tier = getTierInfo(power);
  
  // Auto-detect highlight stat
  if (!highlightStat) {
    const highest = getHighestStat(animal);
    highlightStat = highest.key;
  }
  
  const statValue = animal[highlightStat] || 0;
  const statColors = STAT_COLORS[highlightStat];
  
  // Generate fact text if not provided
  if (!factText) {
    const percentile = statValue >= 90 ? 'top 1%' : statValue >= 80 ? 'top 5%' : statValue >= 70 ? 'top 10%' : 'top 25%';
    factText = `With a ${highlightStat} rating of ${Math.round(statValue)}/100, the ${animal.name} ranks in the ${percentile} of all species in the database for this attribute.`;
  }
  
  // === BACKGROUND ===
  const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width);
  bgGrad.addColorStop(0, `${statColors.main}15`);
  bgGrad.addColorStop(0.5, '#10101a');
  bgGrad.addColorStop(1, '#0a0814');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);
  
  // === CARD FRAME ===
  drawCardFrame(ctx, 16, 16, width - 32, height - 32, tier.rarity);
  
  // === HEADER ===
  ctx.fillStyle = statColors.main;
  ctx.font = 'bold 18px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('📊 STAT SPOTLIGHT 📊', width / 2, 60);
  
  // === ANIMAL IMAGE (large, circular) ===
  const imgX = width / 2;
  const imgY = 230;
  const imgRadius = 140;
  
  // Glow ring
  ctx.beginPath();
  ctx.arc(imgX, imgY, imgRadius + 15, 0, Math.PI * 2);
  ctx.strokeStyle = statColors.main;
  ctx.lineWidth = 4;
  ctx.shadowColor = statColors.glow;
  ctx.shadowBlur = 30;
  ctx.stroke();
  ctx.shadowBlur = 0;
  
  // Image background
  ctx.beginPath();
  ctx.arc(imgX, imgY, imgRadius + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0a14';
  ctx.fill();
  
  const animalImg = await getAnimalImage(animal.image);
  if (animalImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(imgX, imgY, imgRadius, 0, Math.PI * 2);
    ctx.clip();
    
    const imgAspect = animalImg.width / animalImg.height;
    let dw, dh;
    if (imgAspect > 1) {
      dh = imgRadius * 2;
      dw = dh * imgAspect;
    } else {
      dw = imgRadius * 2;
      dh = dw / imgAspect;
    }
    ctx.drawImage(animalImg, imgX - dw / 2, imgY - dh / 2, dw, dh);
    ctx.restore();
  }
  
  // Border ring
  ctx.beginPath();
  ctx.arc(imgX, imgY, imgRadius + 3, 0, Math.PI * 2);
  ctx.strokeStyle = statColors.main;
  ctx.lineWidth = 4;
  ctx.stroke();
  
  // === ANIMAL NAME ===
  ctx.fillStyle = COLORS.textWhite;
  ctx.font = 'bold 36px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(animal.name.toUpperCase(), width / 2, imgY + imgRadius + 50);
  
  // Star rating
  drawStarRating(ctx, width / 2, imgY + imgRadius + 80, tier.stars, 5, 18);
  
  // === BIG STAT DISPLAY ===
  const statY = 510;
  
  // Stat value (huge)
  ctx.fillStyle = statColors.main;
  ctx.font = 'bold 120px Arial';
  ctx.textAlign = 'center';
  ctx.shadowColor = statColors.glow;
  ctx.shadowBlur = 30;
  ctx.fillText(Math.round(statValue).toString(), width / 2, statY + 80);
  ctx.shadowBlur = 0;
  
  // "/100" and stat name
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = 'bold 24px Arial';
  ctx.fillText(`/ 100  ${highlightStat.toUpperCase()}`, width / 2, statY + 115);
  
  // Big stat bar
  const barX = 100;
  const barWidth = width - 200;
  const barHeight = 24;
  const barY = statY + 140;
  
  roundRect(ctx, barX, barY, barWidth, barHeight, barHeight / 2);
  ctx.fillStyle = '#1a1a2e';
  ctx.fill();
  
  const fillWidth = (statValue / 100) * barWidth;
  const barGrad = ctx.createLinearGradient(barX, 0, barX + fillWidth, 0);
  barGrad.addColorStop(0, statColors.dark);
  barGrad.addColorStop(0.5, statColors.main);
  barGrad.addColorStop(1, statColors.glow);
  
  ctx.shadowColor = statColors.glow;
  ctx.shadowBlur = 15;
  roundRect(ctx, barX, barY, fillWidth, barHeight, barHeight / 2);
  ctx.fillStyle = barGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  
  // === FACT TEXT BOX ===
  const factY = barY + 50;
  const factHeight = 120;
  
  roundRect(ctx, 60, factY, width - 120, factHeight, 12);
  ctx.fillStyle = 'rgba(10, 10, 20, 0.8)';
  ctx.fill();
  ctx.strokeStyle = statColors.main;
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Fact text (word wrap)
  ctx.fillStyle = COLORS.textLight;
  ctx.font = '18px Arial';
  ctx.textAlign = 'center';
  
  const words = factText.split(' ');
  let line = '';
  let lineY = factY + 35;
  const maxWidth = width - 160;
  const lineHeight = 26;
  
  for (const word of words) {
    const testLine = line + word + ' ';
    if (ctx.measureText(testLine).width > maxWidth && line !== '') {
      ctx.fillText(line.trim(), width / 2, lineY);
      line = word + ' ';
      lineY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), width / 2, lineY);
  
  // === POWER SCORE (corner) ===
  drawPowerScore(ctx, width - 90, height - 100, 45, power);
  
  // === BRANDING ===
  await drawBranding(ctx, 40, height - 60, width - 180);
  
  // === SAVE ===
  const filename = `stat-${animal.name.toLowerCase().replace(/\s+/g, '-')}-${highlightStat}-${Date.now()}.png`;
  const filepath = path.join(OUTPUT_DIR, filename);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filepath, buffer);
  
  console.log(`[ImageGen] Created stat spotlight card: ${filename}`);
  return { filepath, buffer, filename };
}

// =============================================================================
// EXPORTS
// =============================================================================

export default {
  generateSpotlightImage,
  generateMatchupImage,
  generateRankingsImage,
  generateFunFactImage,
  calculatePowerScore
};
