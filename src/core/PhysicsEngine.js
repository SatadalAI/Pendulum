import { PHYSICS } from '../config/constants.js';

/**
 * PhysicsEngine - Double Pendulum Lagrangian Dynamics
 */
export class PhysicsEngine {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.reset();
    }

    reset() {
        // Rod lengths
        this.r1 = PHYSICS.ROD_LENGTH_1;
        this.r2 = PHYSICS.ROD_LENGTH_2;

        // Masses
        this.m1 = PHYSICS.DEFAULT_MASS;
        this.m2 = PHYSICS.DEFAULT_MASS;

        // Gravity
        this.g = PHYSICS.DEFAULT_GRAVITY;

        // Angles (radians from vertical)
        this.a1 = Math.PI / 2;
        this.a2 = Math.PI / 2;

        // Angular velocities
        this.a1_v = 0;
        this.a2_v = 0;

        // Damping
        this.damping = PHYSICS.DAMPING;

        // State flags
        this.isPaused = false;

        // Active modifiers
        this.modifiers = {
            airResistance: false,
            elasticity: false,
            iceMeltingRate: 0 // Ball shrink rate per second
        };

        // Ball size multiplier (for ice melting)
        this.ballSizeMultiplier = 1.0;
    }

    /**
     * Set gravity
     */
    setGravity(value) {
        this.g = value;
    }

    /**
     * Set masses
     */
    setMass(bob, value) {
        if (bob === 1) this.m1 = value;
        else if (bob === 2) this.m2 = value;
    }

    /**
     * Pause/resume physics
     */
    setPaused(paused) {
        this.isPaused = paused;
    }

    /**
     * Set modifier state
     */
    setModifier(name, value) {
        if (name in this.modifiers) {
            this.modifiers[name] = value;
        }
    }

    /**
     * Get current bob positions
     */
    getBobPositions() {
        const x1 = this.r1 * Math.sin(this.a1);
        const y1 = this.r1 * Math.cos(this.a1);
        const x2 = x1 + this.r2 * Math.sin(this.a2);
        const y2 = y1 + this.r2 * Math.cos(this.a2);
        return { x1, y1, x2, y2 };
    }

    /**
     * Set angle for a bob (used during dragging)
     */
    setAngle(bob, angle) {
        if (bob === 1) {
            this.a1 = angle;
            this.a1_v = 0;
            this.a2_v = 0;
        } else if (bob === 2) {
            this.a2 = angle;
            this.a1_v = 0;
            this.a2_v = 0;
        }
    }

    /**
     * Apply velocity on release (throw)
     */
    applyThrowVelocity(bob, velocity) {
        if (bob === 1) {
            this.a1_v = velocity;
        } else if (bob === 2) {
            this.a2_v = velocity;
            this.a1_v = velocity * 0.5; // Transfer some momentum
        }
    }

    /**
     * Apply external impulse (for atom collisions)
     */
    applyImpulse(forceX, forceY) {
        // Convert force to angular impulse
        const { x2, y2 } = this.getBobPositions();
        const dist = Math.sqrt(x2 * x2 + y2 * y2);
        if (dist > 0) {
            this.a2_v += (forceX * 0.01) / (this.m2 * dist);
        }
    }

    /**
     * Main physics update - Lagrangian mechanics
     */
    update(deltaTime = 1) {
        if (this.isPaused) return;

        const { m1, m2, g, r1, r2, a1, a2, a1_v, a2_v } = this;

        // Lagrangian equations of motion for double pendulum
        const num1 = -g * (2 * m1 + m2) * Math.sin(a1);
        const num2 = -m2 * g * Math.sin(a1 - 2 * a2);
        const num3 = -2 * Math.sin(a1 - a2) * m2 *
            (a2_v * a2_v * r2 + a1_v * a1_v * r1 * Math.cos(a1 - a2));
        const den1 = r1 * (2 * m1 + m2 - m2 * Math.cos(2 * a1 - 2 * a2));

        const num4 = 2 * Math.sin(a1 - a2);
        const num5 = a1_v * a1_v * r1 * (m1 + m2);
        const num6 = g * (m1 + m2) * Math.cos(a1);
        const num7 = a2_v * a2_v * r2 * m2 * Math.cos(a1 - a2);
        const den2 = r2 * (2 * m1 + m2 - m2 * Math.cos(2 * a1 - 2 * a2));

        // Angular accelerations
        let a1_a = (num1 + num2 + num3) / den1;
        let a2_a = (num4 * (num5 + num6 + num7)) / den2;

        // NaN protection - reset if values become invalid
        if (isNaN(a1_a) || isNaN(a2_a) || !isFinite(a1_a) || !isFinite(a2_a)) {
            this.a1_v = 0;
            this.a2_v = 0;
            return;
        }

        // Update velocities
        this.a1_v += a1_a;
        this.a2_v += a2_a;

        // Clamp velocities to prevent instability
        const maxVelocity = 0.5;
        this.a1_v = Math.max(-maxVelocity, Math.min(maxVelocity, this.a1_v));
        this.a2_v = Math.max(-maxVelocity, Math.min(maxVelocity, this.a2_v));

        // Update angles
        this.a1 += this.a1_v;
        this.a2 += this.a2_v;

        // NaN protection for angles
        if (isNaN(this.a1) || isNaN(this.a2)) {
            this.a1 = Math.PI / 2;
            this.a2 = Math.PI / 2;
            this.a1_v = 0;
            this.a2_v = 0;
        }

        // Apply damping
        let dampingFactor = this.damping;

        // Air resistance modifier increases damping
        if (this.modifiers.airResistance) {
            dampingFactor *= 0.98;
        }

        this.a1_v *= dampingFactor;
        this.a2_v *= dampingFactor;

        // Ice melting - shrink ball over time
        if (this.modifiers.iceMeltingRate > 0) {
            this.ballSizeMultiplier = Math.max(
                0.3,
                this.ballSizeMultiplier - this.modifiers.iceMeltingRate * (deltaTime / 1000)
            );
        }
    }

    /**
     * Get effective ball radius (affected by ice melting)
     */
    getEffectiveBallRadius(baseRadius) {
        return baseRadius * this.ballSizeMultiplier;
    }

    /**
     * Calculate angle from position (for dragging)
     */
    calculateAngle(x, y, originX = 0, originY = 0) {
        return Math.atan2(x - originX, y - originY);
    }
}
