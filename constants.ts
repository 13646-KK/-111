import { Color } from 'three';

// Aesthetic Colors - "Trump Luxury" Style
export const COLORS = {
  EMERALD_DEEP: new Color('#023e18'),
  EMERALD_LIGHT: new Color('#1c6b36'),
  GOLD_METALLIC: new Color('#FFD700'),
  GOLD_ROSE: new Color('#E0BFB8'),
  RED_VELVET: new Color('#8a0303'),
  RED_BRIGHT: new Color('#C41E3A'),
  BLUE_ICE: new Color('#a5f2f3'),
  PURPLE_ROYAL: new Color('#4a0e4e'),
  SILVER: new Color('#C0C0C0'),
  WHITE: new Color('#FFFFFF'),
  GLOW: new Color('#fffae3')
};

export const CONFIG = {
  FOLIAGE_COUNT: 5000,
  ORNAMENT_COUNT: 700, // Reduced from 1200 for a more sparse, elegant look
  SNOW_GLOBE_COUNT: 40,
  STICK_COUNT: 60,
  SPIRAL_COUNT: 5, // Reduced from 12 for less dense lines
  TREE_HEIGHT: 18, 
  TREE_RADIUS: 6.5, 
  EXPLOSION_RADIUS: 30,
  ANIMATION_SPEED: 2.0,
  BLOOM_THRESHOLD: 0.6,
  BLOOM_INTENSITY: 1.8,
  BLOOM_RADIUS: 0.7,
};
