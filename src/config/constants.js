/**
 * Game Constants and Configuration
 */
export const PHYSICS = {
    DEFAULT_GRAVITY: 1.0,
    DEFAULT_MASS: 5,
    ROD_LENGTH_1: 150,
    ROD_LENGTH_2: 150,
    DAMPING: 0.985,           // Higher = slower (was 0.998)
    MAX_VELOCITY: 0.25,       // Lower = slower (was 0.5)
    THROW_VELOCITY_SCALE: 0.3 // Scale down throw speed
};

export const LEVELS = [
    {
        id: 1,
        timer: 30,
        throws: Infinity,
        gravity: 0,
        theme: 'space',
        effect: 'gravityToggle',
        effectDesc: 'Gravity toggles inner/outer'
    },
    {
        id: 2,
        timer: 25,
        throws: Infinity,
        gravity: 0.3,
        theme: 'sky',
        effect: 'windGusts',
        effectDesc: 'Random wind from sides'
    },
    {
        id: 3,
        timer: 20,
        throws: 7,
        gravity: 1.0,
        theme: 'ground',
        effect: 'elasticity',
        effectDesc: 'Rod stretches and bounces'
    },
    {
        id: 4,
        timer: 15,
        throws: 5,
        gravity: 1.2,
        theme: 'mine',
        effect: 'magnetPull',
        effectDesc: 'Magnetic pull from random direction'
    },
    {
        id: 5,
        timer: 10,
        throws: 3,
        gravity: 0.6,
        theme: 'atomic',
        effect: 'iceMelting',
        effectDesc: 'Ball shrinks over time'
    }
];

export const THEMES = {
    space: {
        bg: '#000011',
        accent: '#9333ea',
        pendulum: '#ffffff',
        bob: '#c084fc',
        particles: ['#9333ea', '#a855f7', '#c084fc'],
        glow: '#9333ea'
    },
    sky: {
        bg: '#1a3a5c',
        accent: '#87ceeb',
        pendulum: '#4169e1',
        bob: '#ffffff',
        particles: ['#ffffff', '#f0f8ff', '#87ceeb'],
        glow: '#87ceeb'
    },
    ground: {
        bg: '#0a1f0a',
        accent: '#4ade80',
        pendulum: '#8b4513',
        bob: '#22c55e',
        particles: ['#22c55e', '#86efac', '#a3e635'],
        glow: '#4ade80'
    },
    mine: {
        bg: '#1a0a00',
        accent: '#ff4500',
        pendulum: '#ffa500',
        bob: '#ff6b00',
        particles: ['#ff4500', '#ff6b00', '#ffcc00'],
        glow: '#ff4500'
    },
    atomic: {
        bg: '#0a0a1a',
        accent: '#00ffff',
        pendulum: '#ff00ff',
        bob: '#00ffff',
        particles: ['#00ffff', '#ff00ff', '#ffff00'],
        glow: '#00ffff'
    }
};

export const GAME = {
    TARGET_RADIUS: 20,          // Smaller target (was 30)
    BOB_BASE_RADIUS: 10,
    STREAK_TO_LEVEL_UP: 10,
    MAX_CONSECUTIVE_MISSES: 3,
    TRAIL_LENGTH: 200,
    POWERUP_TIME_WINDOW: 3000,
    MAX_POWERUP_CHARGES: 3,
    STARTING_POWERUP_CHARGES: 5,
    LEVEL_TIMEOUT: 300000
};

export const POWERUPS = {
    TIME_FREEZE: { name: 'Time Freeze', duration: 3000, icon: '🕐' },
    MAGNET: { name: 'Target Magnet', duration: 5000, icon: '🧲' },
    EXTRA_THROW: { name: 'Extra Throw', amount: 2, icon: '🎯' },
    SLOW_MO: { name: 'Slow Motion', duration: 4000, icon: '🐌' },
    VELOCITY_BOOST: { name: 'Speed Boost', multiplier: 2.0, icon: '⚡' }
};
