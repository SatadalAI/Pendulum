import { Events } from './EventBus.js';
import { PHYSICS } from '../config/constants.js';

/**
 * InputManager - Simple drag and flick controls
 * Throw speed is based on drag velocity - no charging
 */
export class InputManager {
    constructor(canvas, physics, eventBus) {
        this.canvas = canvas;
        this.physics = physics;
        this.eventBus = eventBus;

        this.centerX = 0;
        this.centerY = 0;

        // Drag state
        this.isDragging = false;
        this.draggedBob = 0;

        // Velocity tracking
        this.lastAngle = 0;
        this.angleVelocity = 0;
        this.lastMoveTime = 0;

        this.setupListeners();
    }

    setCenter(x, y) {
        this.centerX = x;
        this.centerY = y;
    }

    getPointerPosition(event) {
        const rect = this.canvas.getBoundingClientRect();
        let clientX, clientY;

        if (event.touches && event.touches.length > 0) {
            clientX = event.touches[0].clientX;
            clientY = event.touches[0].clientY;
        } else if (event.changedTouches && event.changedTouches.length > 0) {
            clientX = event.changedTouches[0].clientX;
            clientY = event.changedTouches[0].clientY;
        } else {
            clientX = event.clientX;
            clientY = event.clientY;
        }

        return {
            x: clientX - rect.left - this.centerX,
            y: clientY - rect.top - this.centerY
        };
    }

    checkBobHit(pointerX, pointerY) {
        const { x1, y1 } = this.physics.getBobPositions();
        const hitRadius = 60;

        const dist1 = Math.sqrt((pointerX - x1) ** 2 + (pointerY - y1) ** 2);
        if (dist1 < hitRadius) return 1;

        return 0;
    }

    setupListeners() {
        this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
        this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
        window.addEventListener('pointerup', (e) => this.onPointerUp(e));
        window.addEventListener('pointercancel', (e) => this.onPointerUp(e));

        this.canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    }

    onPointerDown(event) {
        event.preventDefault();
        const pos = this.getPointerPosition(event);
        const hitBob = this.checkBobHit(pos.x, pos.y);

        if (hitBob === 1) {
            this.isDragging = true;
            this.draggedBob = 1;
            this.lastAngle = this.physics.a1;
            this.angleVelocity = 0;
            this.lastMoveTime = performance.now();

            this.eventBus.emit(Events.DRAG_START, { bob: hitBob, x: pos.x, y: pos.y });
        }
    }

    onPointerMove(event) {
        if (!this.isDragging) return;
        event.preventDefault();

        const pos = this.getPointerPosition(event);
        const now = performance.now();
        const dt = now - this.lastMoveTime;

        // Calculate new angle
        const angle = this.physics.calculateAngle(pos.x, pos.y, 0, 0);

        // Track velocity (smoothed)
        if (dt > 0) {
            const newVelocity = (angle - this.lastAngle) / (dt * 0.016);
            this.angleVelocity = this.angleVelocity * 0.7 + newVelocity * 0.3;
        }

        this.lastAngle = this.physics.a1;
        this.physics.setAngle(1, angle);
        this.lastMoveTime = now;

        this.eventBus.emit(Events.DRAG_MOVE, {
            bob: this.draggedBob,
            x: pos.x,
            y: pos.y
        });
    }

    onPointerUp(event) {
        if (!this.isDragging) return;

        // Apply throw velocity based on drag motion (scaled down for control)
        const velocity = this.angleVelocity * PHYSICS.THROW_VELOCITY_SCALE;

        this.physics.applyThrowVelocity(1, velocity);
        this.eventBus.emit(Events.THROW, { bob: 1, velocity });

        this.isDragging = false;
        this.draggedBob = 0;
        this.angleVelocity = 0;

        this.eventBus.emit(Events.DRAG_END, {});
    }

    isDraggingBob() { return this.isDragging; }
    getDraggedBob() { return this.draggedBob; }
    getChargeLevel() { return 0; } // No charging
}
