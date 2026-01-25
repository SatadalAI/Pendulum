import { THEMES, GAME } from '../config/constants.js';

/**
 * Renderer - Canvas drawing with theme support
 */
export class Renderer {
    constructor(canvas, physics, eventBus) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.physics = physics;
        this.eventBus = eventBus;

        // Center coordinates
        this.cx = 0;
        this.cy = 0;

        // Current theme
        this.theme = THEMES.atomic;
        this.currentThemeName = 'atomic';

        // Background images
        this.backgrounds = {};
        this.currentBackground = null;
        this.loadBackgrounds();

        // Trail
        this.trail = [];

        // Target
        this.target = null;
        this.targetPulse = 0;

        // Timer ring
        this.timerProgress = 1;

        // Particles
        this.particles = [];

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    loadBackgrounds() {
        const themes = ['atomic', 'mine', 'ground', 'sky', 'space'];
        themes.forEach(name => {
            const img = new Image();
            img.src = `assets/backgrounds/${name}.png`;
            img.onload = () => {
                this.backgrounds[name] = img;
                if (name === this.currentThemeName) {
                    this.currentBackground = img;
                }
            };
        });
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.cx = this.canvas.width / 2;
        this.cy = this.canvas.height / 3;
    }

    getCenter() {
        return { x: this.cx, y: this.cy };
    }

    setTheme(themeName) {
        if (THEMES[themeName]) {
            this.theme = THEMES[themeName];
            this.currentThemeName = themeName;
            this.currentBackground = this.backgrounds[themeName] || null;
        }
    }

    setTarget(target) {
        this.target = target;
    }

    setTimerProgress(progress) {
        this.timerProgress = progress;
    }

    setChargeLevel(level) {
        this.chargeLevel = level;
    }

    clearTrail() {
        this.trail = [];
    }

    addParticle(x, y, color) {
        for (let i = 0; i < 30; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 1.0,
                color
            });
        }
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.02;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    draw(isDragging) {
        const { ctx, cx, cy, theme } = this;
        const { x1, y1, x2, y2 } = this.physics.getBobPositions();

        // Draw background
        if (this.currentBackground) {
            // Draw image covering canvas while maintaining aspect ratio
            const img = this.currentBackground;
            const scale = Math.max(
                this.canvas.width / img.width,
                this.canvas.height / img.height
            );
            const w = img.width * scale;
            const h = img.height * scale;
            const x = (this.canvas.width - w) / 2;
            const y = (this.canvas.height - h) / 2;
            ctx.drawImage(img, x, y, w, h);

            // Add slight overlay for better visibility
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else {
            ctx.fillStyle = theme.bg;
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }

        ctx.save();
        ctx.translate(cx, cy);

        // Draw target
        if (this.target && this.target.active) {
            this.drawTarget();
        }

        // Update trail
        if (!isDragging) {
            this.trail.push({ x: x2, y: y2 });
            if (this.trail.length > GAME.TRAIL_LENGTH) {
                this.trail.shift();
            }
        }

        // Draw trail
        this.drawTrail();

        // Draw pendulum
        this.drawPendulum(x1, y1, x2, y2, isDragging);

        // Draw particles
        this.drawParticles();

        ctx.restore();

        this.updateParticles();
    }

    drawTarget() {
        const { ctx, target, theme } = this;
        this.targetPulse += 0.05;
        const pulseSize = Math.sin(this.targetPulse) * 5;

        // Timer ring
        const timerColor = this.getTimerColor();
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.r + 8, -Math.PI / 2,
            -Math.PI / 2 + (Math.PI * 2 * this.timerProgress));
        ctx.strokeStyle = timerColor;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Outer ring
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.r + pulseSize, 0, Math.PI * 2);
        ctx.strokeStyle = `${theme.accent}80`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner fill
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.r - 10, 0, Math.PI * 2);
        ctx.fillStyle = `${theme.accent}33`;
        ctx.fill();

        // Text
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HIT', target.x, target.y);
    }

    getTimerColor() {
        if (this.timerProgress > 0.5) return '#4ade80'; // Green
        if (this.timerProgress > 0.2) return '#facc15'; // Yellow
        return '#ef4444'; // Red
    }

    drawTrail() {
        const { ctx, trail, theme } = this;
        if (trail.length < 2) return;

        ctx.beginPath();
        for (let i = 0; i < trail.length - 1; i++) {
            ctx.moveTo(trail[i].x, trail[i].y);
            ctx.lineTo(trail[i + 1].x, trail[i + 1].y);
        }
        ctx.strokeStyle = `${theme.accent}4D`;
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    drawPendulum(x1, y1, x2, y2, isDragging) {
        const { ctx, theme, physics } = this;
        const draggedBob = isDragging ? 1 : 0; // Simplified

        // Rods
        ctx.strokeStyle = theme.pendulum;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Bob 1 (middle bob - draggable)
        const bob1Radius = GAME.BOB_BASE_RADIUS + physics.m1;
        ctx.fillStyle = isDragging ? theme.accent : '#888';
        ctx.beginPath();
        ctx.arc(x1, y1, bob1Radius, 0, Math.PI * 2);
        ctx.fill();

        // Add glow when dragging
        if (isDragging) {
            ctx.shadowBlur = 20;
            ctx.shadowColor = theme.accent;
            ctx.beginPath();
            ctx.arc(x1, y1, bob1Radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        // Bob 2 (target-hitting ball)
        const bob2BaseRadius = GAME.BOB_BASE_RADIUS + physics.m2;
        const bob2Radius = physics.getEffectiveBallRadius(bob2BaseRadius);

        ctx.fillStyle = theme.bob;
        ctx.shadowBlur = 15;
        ctx.shadowColor = theme.glow;
        ctx.beginPath();
        ctx.arc(x2, y2, bob2Radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Pivot point
        ctx.fillStyle = '#666';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    drawParticles() {
        const { ctx, particles } = this;
        for (const p of particles) {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}
