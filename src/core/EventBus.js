/**
 * EventBus - Pub/Sub system for decoupled communication
 */
export class EventBus {
    constructor() {
        this.listeners = new Map();
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(callback);
        return () => this.off(event, callback);
    }

    off(event, callback) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).delete(callback);
        }
    }

    emit(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`EventBus error in ${event}:`, error);
                }
            });
        }
    }

    once(event, callback) {
        const unsubscribe = this.on(event, (data) => {
            unsubscribe();
            callback(data);
        });
        return unsubscribe;
    }
}

// Event constants
export const Events = {
    // Game flow
    GAME_START: 'game:start',
    GAME_STOP: 'game:stop',
    GAME_OVER: 'game:over',
    GAME_VICTORY: 'game:victory',
    LEVEL_UP: 'level:up',
    LEVEL_UP_READY: 'level:upReady',
    LEVEL_CHANGE: 'level:change',
    LEVEL_TIMEOUT: 'level:timeout',

    // Target events
    TARGET_SPAWN: 'target:spawn',
    TARGET_HIT: 'target:hit',
    TARGET_MISS: 'target:miss',
    TIMER_EXPIRED: 'timer:expired',
    STREAK_RESET: 'streak:reset',

    // Input events
    DRAG_START: 'input:dragStart',
    DRAG_MOVE: 'input:dragMove',
    DRAG_END: 'input:dragEnd',
    THROW: 'input:throw',
    DOUBLE_TAP: 'input:doubleTap',
    CHARGE_START: 'input:chargeStart',
    CHARGE_RELEASE: 'input:chargeRelease',

    // Score events
    SCORE_UPDATE: 'score:update',
    POWERUP_CHARGE: 'powerup:charge',
    POWERUP_USE: 'powerup:use',
    POWERUP_ACTIVATED: 'powerup:activated',

    // Physics events
    COLLISION: 'physics:collision'
};
