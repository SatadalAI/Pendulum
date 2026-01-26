import { LEVELS, GAME } from '../config/constants.js';
import { Events } from '../core/EventBus.js';

/**
 * LevelManager - Handles levels, targets, timer, and effects
 */
export class LevelManager {
    constructor(physics, eventBus) {
        this.physics = physics;
        this.eventBus = eventBus;

        this.currentLevel = 1;
        this.target = { x: 0, y: 0, r: GAME.TARGET_RADIUS, active: false };
        this.timerRemaining = 0;
        this.timerTotal = 0;
        this.isGameActive = false;
        this.timerPaused = false;

        // Level timeout (5 minutes)
        this.levelStartTime = 0;
        this.levelTimeRemaining = GAME.LEVEL_TIMEOUT;

        // Effect state
        this.effectState = {
            magnetDirection: 0,
            magnetHitCount: 0,
            gravityToggleInward: true,
            lastToggleTime: 0
        };

        this.setupListeners();
    }

    setupListeners() {
        this.eventBus.on(Events.LEVEL_UP_READY, () => this.levelUp());
        this.eventBus.on(Events.TARGET_HIT, () => {
            this.effectState.magnetHitCount++;
            if (this.effectState.magnetHitCount >= 3) {
                this.effectState.magnetHitCount = 0;
                this.effectState.magnetDirection = Math.floor(Math.random() * 4);
            }
        });
    }

    getLevelConfig() {
        return LEVELS.find(l => l.id === this.currentLevel) || LEVELS[0];
    }

    startGame() {
        this.currentLevel = 1;
        this.isGameActive = true;
        this.physics.ballSizeMultiplier = 1.0;
        this.levelStartTime = Date.now();
        this.levelTimeRemaining = GAME.LEVEL_TIMEOUT;
        this.resetEffectState();
        this.applyLevelSettings();
        this.spawnTarget();
        this.eventBus.emit(Events.GAME_START, { level: this.currentLevel });
    }

    stopGame() {
        this.isGameActive = false;
        this.target.active = false;
        this.eventBus.emit(Events.GAME_STOP, {});
    }

    resetEffectState() {
        this.effectState = {
            magnetDirection: Math.floor(Math.random() * 4),
            magnetHitCount: 0,
            gravityToggleInward: true,
            lastToggleTime: Date.now()
        };
        this.levelStartTime = Date.now();
        this.levelTimeRemaining = GAME.LEVEL_TIMEOUT;
    }

    applyLevelSettings() {
        const config = this.getLevelConfig();
        this.physics.setGravity(config.gravity);
        this.eventBus.emit(Events.LEVEL_CHANGE, {
            level: this.currentLevel,
            config
        });
    }

    setBounds(bounds) {
        this.bounds = bounds;
    }

    spawnTarget() {
        const config = this.getLevelConfig();
        this.target.active = true;

        // Calculate max reachable distance
        const maxReach = this.physics.r1 + this.physics.r2 - 30;
        const minReach = 60;

        // Spawn within pendulum reach AND safe screen bounds
        let attempts = 0;
        do {
            // Generate position within circular reach
            const angle = Math.random() * Math.PI * 2;
            const dist = minReach + Math.random() * (maxReach - minReach);

            this.target.x = Math.sin(angle) * dist;
            this.target.y = Math.cos(angle) * dist;

            // Check if within screen bounds (if available)
            if (this.bounds) {
                const padding = GAME.TARGET_RADIUS + 5;
                const inBounds = (
                    this.target.x > this.bounds.left + padding &&
                    this.target.x < this.bounds.right - padding &&
                    this.target.y > padding &&
                    this.target.y < this.bounds.bottom - padding
                );

                if (inBounds || attempts > 20) break;
            } else {
                break;
            }
            attempts++;
        } while (attempts < 25);

        this.timerTotal = config.timer;
        this.timerRemaining = config.timer;

        this.eventBus.emit(Events.TARGET_SPAWN, {
            target: this.target,
            timer: this.timerTotal,
            throws: config.throws
        });
    }

    levelUp() {
        if (this.currentLevel < LEVELS.length) {
            this.currentLevel++;
            this.resetEffectState();
            this.physics.ballSizeMultiplier = 1.0;
            const config = this.getLevelConfig();
            this.applyLevelSettings();
            this.eventBus.emit(Events.LEVEL_UP, {
                level: this.currentLevel,
                effectDesc: config.effectDesc
            });
            this.spawnTarget();
        } else {
            this.eventBus.emit(Events.GAME_VICTORY, {});
        }
    }

    checkCollision(x2, y2, bobRadius) {
        if (!this.isGameActive || !this.target.active) return false;

        const dist = Math.sqrt(
            (x2 - this.target.x) ** 2 +
            (y2 - this.target.y) ** 2
        );

        if (dist < this.target.r + bobRadius) {
            const isPerfect = dist < 8; // Perfect hit if very close to center

            this.eventBus.emit(Events.TARGET_HIT, {
                x: this.target.x,
                y: this.target.y,
                isPerfect
            });
            this.spawnTarget();
            return true;
        }
        return false;
    }

    update(deltaTime) {
        if (!this.isGameActive || !this.target.active) return;

        // Target timer
        if (!this.timerPaused) {
            this.timerRemaining -= deltaTime / 1000;

            if (this.timerRemaining <= 0) {
                this.timerRemaining = 0;
                this.eventBus.emit(Events.TIMER_EXPIRED, {
                    x: this.target.x,
                    y: this.target.y
                });
                this.eventBus.emit(Events.TARGET_MISS, {});
                this.spawnTarget();
            }
        }

        // Level timeout (5 minutes)
        this.levelTimeRemaining -= deltaTime;
        if (this.levelTimeRemaining <= 0) {
            this.triggerLevelTimeout();
        }

        // Gravity toggle for atomic level
        const config = this.getLevelConfig();
        if (config.effect === 'gravityToggle') {
            const now = Date.now();
            if (now - this.effectState.lastToggleTime >= 3000) {
                this.effectState.gravityToggleInward = !this.effectState.gravityToggleInward;
                this.effectState.lastToggleTime = now;
            }
        }
    }

    triggerLevelTimeout() {
        const config = this.getLevelConfig();
        const reasons = {
            'space': 'Ice melted completely!',
            'sky': 'Blown away by the wind!',
            'ground': 'Pendulum broke and fell!',
            'mine': 'Pulled into the depths!',
            'atomic': 'Atomic explosion!'
        };

        this.eventBus.emit(Events.LEVEL_TIMEOUT, {
            level: this.currentLevel,
            theme: config.theme,
            reason: reasons[config.theme] || 'Time ran out!'
        });

        this.eventBus.emit(Events.GAME_OVER, {
            reason: 'timeout',
            theme: config.theme,
            message: reasons[config.theme],
            finalStreak: 0
        });
    }

    getTimerProgress() {
        return this.timerTotal > 0 ? this.timerRemaining / this.timerTotal : 0;
    }

    getLevelTimeRemaining() {
        return Math.max(0, this.levelTimeRemaining);
    }

    getLevelTimeProgress() {
        return this.levelTimeRemaining / GAME.LEVEL_TIMEOUT;
    }

    getTarget() { return this.target; }
    getCurrentLevel() { return this.currentLevel; }
    getEffectState() { return this.effectState; }
}
