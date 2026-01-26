import { Events } from '../core/EventBus.js';
import { GAME, LEVELS } from '../config/constants.js';

/**
 * ScoreManager - Tracks streak, lives, misses, and powerup charges
 */
export class ScoreManager {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.reset();
        this.loadHighScore();
        this.setupListeners();
    }

    reset() {
        this.streak = 0;
        this.levelStreak = 0;
        this.throws = Infinity;
        this.consecutiveMisses = 0;
        this.powerupCharges = GAME.STARTING_POWERUP_CHARGES; // Start with 5
        this.lastHitTime = 0;
    }

    loadHighScore() {
        try {
            this.highScore = parseInt(localStorage.getItem('pendulum_highscore')) || 0;
        } catch {
            this.highScore = 0;
        }
    }

    saveHighScore() {
        try {
            if (this.streak > this.highScore) {
                this.highScore = this.streak;
                localStorage.setItem('pendulum_highscore', this.highScore.toString());
            }
        } catch {
            // localStorage not available
        }
    }

    setupListeners() {
        this.eventBus.on(Events.TARGET_HIT, () => this.onTargetHit());
        this.eventBus.on(Events.TARGET_MISS, () => this.onTargetMiss());
        this.eventBus.on(Events.THROW, () => this.onThrow());
        this.eventBus.on(Events.GAME_START, () => this.reset());
    }

    setThrowsForLevel(levelConfig) {
        this.currentLevelConfig = levelConfig;
        this.throws = levelConfig.throws;
        this.levelStreak = 0;
        this.emitUpdate();
    }

    onTargetHit() {
        const now = Date.now();

        // Check if hit within time window for powerup charge
        if (this.lastHitTime > 0 && (now - this.lastHitTime) <= GAME.POWERUP_TIME_WINDOW) {
            if (this.powerupCharges < GAME.MAX_POWERUP_CHARGES) {
                this.powerupCharges++;
                this.eventBus.emit(Events.POWERUP_CHARGE, { charges: this.powerupCharges });
            }
        }

        this.lastHitTime = now;
        this.streak++;
        this.levelStreak++;
        this.consecutiveMisses = 0; // Reset misses on hit

        // Reset throws for current level on hit
        if (this.currentLevelConfig && this.currentLevelConfig.throws !== Infinity) {
            this.throws = this.currentLevelConfig.throws;
        }

        // Check level up
        if (this.levelStreak >= GAME.STREAK_TO_LEVEL_UP) {
            this.eventBus.emit(Events.LEVEL_UP_READY, {});
        }

        this.emitUpdate();
    }

    onTargetMiss() {
        this.consecutiveMisses++;
        this.saveHighScore();

        if (this.consecutiveMisses >= GAME.MAX_CONSECUTIVE_MISSES) {
            this.eventBus.emit(Events.GAME_OVER, {
                reason: 'misses',
                finalStreak: this.streak
            });
        } else {
            // Reset level streak but not total streak
            this.levelStreak = 0;
            this.emitUpdate();
        }
    }

    onThrow() {
        if (this.throws !== Infinity) {
            this.throws--;

            if (this.throws <= 0) {
                // Reset throws to level max instead of going negative
                if (this.currentLevelConfig) {
                    this.throws = this.currentLevelConfig.throws;
                }
                this.levelStreak = 0;
                this.eventBus.emit(Events.STREAK_RESET, {});
            }

            this.emitUpdate();
        }
    }

    usePowerup() {
        if (this.powerupCharges > 0) {
            this.powerupCharges--;
            this.emitUpdate();
            return true;
        }
        return false;
    }

    emitUpdate() {
        this.eventBus.emit(Events.SCORE_UPDATE, {
            streak: this.streak,
            levelStreak: this.levelStreak,
            throws: this.throws,
            consecutiveMisses: this.consecutiveMisses,
            powerupCharges: this.powerupCharges,
            highScore: this.highScore
        });
    }

    getStreak() { return this.streak; }
    getLevelStreak() { return this.levelStreak; }
    getThrows() { return this.throws; }
    getConsecutiveMisses() { return this.consecutiveMisses; }
    getPowerupCharges() { return this.powerupCharges; }
}
