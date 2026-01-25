import { Events } from '../core/EventBus.js';
import { POWERUPS, GAME } from '../config/constants.js';

/**
 * PowerupManager - Handles random powerups and their effects
 */
export class PowerupManager {
    constructor(physics, levelManager, scoreManager, eventBus) {
        this.physics = physics;
        this.levelManager = levelManager;
        this.scoreManager = scoreManager;
        this.eventBus = eventBus;

        this.activePowerup = null;
        this.powerupTimeout = null;

        this.setupListeners();
    }

    setupListeners() {
        this.eventBus.on(Events.POWERUP_USE, () => this.useRandomPowerup());
    }

    useRandomPowerup() {
        if (!this.scoreManager.usePowerup()) return;

        const powerupTypes = Object.keys(POWERUPS);
        const randomType = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
        const powerup = POWERUPS[randomType];

        this.applyPowerup(randomType, powerup);
    }

    applyPowerup(type, powerup) {
        if (this.powerupTimeout) {
            clearTimeout(this.powerupTimeout);
        }

        this.activePowerup = type;

        switch (type) {
            case 'TIME_FREEZE':
                this.activateTimeFreeze(powerup.duration);
                break;
            case 'MAGNET':
                this.activateMagnet(powerup.duration);
                break;
            case 'EXTRA_THROW':
                this.addExtraThrows(powerup.amount);
                break;
            case 'SLOW_MO':
                this.activateSlowMo(powerup.duration);
                break;
            case 'VELOCITY_BOOST':
                this.activateVelocityBoost(powerup.multiplier);
                break;
        }

        this.eventBus.emit(Events.POWERUP_ACTIVATED, {
            type,
            name: powerup.name,
            icon: powerup.icon
        });
    }

    activateTimeFreeze(duration) {
        this.levelManager.timerPaused = true;

        this.powerupTimeout = setTimeout(() => {
            this.levelManager.timerPaused = false;
            this.activePowerup = null;
        }, duration);
    }

    activateMagnet(duration) {
        this.physics.setModifier('targetMagnet', true);
        this.physics.magnetTarget = this.levelManager.getTarget();

        this.powerupTimeout = setTimeout(() => {
            this.physics.setModifier('targetMagnet', false);
            this.activePowerup = null;
        }, duration);
    }

    addExtraThrows(amount) {
        if (this.scoreManager.throws !== Infinity) {
            this.scoreManager.throws += amount;
            this.scoreManager.emitUpdate();
        }
        this.activePowerup = null;
    }

    activateSlowMo(duration) {
        this.physics.timeScale = 0.5;

        this.powerupTimeout = setTimeout(() => {
            this.physics.timeScale = 1.0;
            this.activePowerup = null;
        }, duration);
    }

    activateVelocityBoost(multiplier) {
        // Instant velocity boost to current pendulum motion
        this.physics.a1_v *= multiplier;
        this.physics.a2_v *= multiplier;
        this.activePowerup = null;
    }

    getActivePowerup() {
        return this.activePowerup;
    }
}
