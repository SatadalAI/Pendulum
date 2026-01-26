import { THEMES, GAME } from '../config/constants.js';

/**
 * Renderer - Canvas drawing with mobile-optimized layout
 */
export class Renderer {
    constructor(canvas, physics, eventBus) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.physics = physics;
        this.eventBus = eventBus;

        this.setupEventHandlers();

        // Layout zones (mobile-safe)
        this.topMargin = 90;    // Title + HUD
        this.bottomMargin = 130; // Button + hint

        // Center coordinates
        this.cx = 0;
        this.cy = 0;

        // Current theme
        this.theme = THEMES.space;
        this.currentThemeName = 'space';

        // Background images
        this.backgrounds = {};
        this.currentBackground = null;
        this.loadBackgrounds();

        // Trail
        this.trail = [];

        // Target
        this.target = null;
        this.targetPulse = 0;

        // Timer 
        this.timerProgress = 1;
        this.levelTimerProgress = 1;

        // Powerup
        this.powerupCharges = 5;
        this.showPowerup = false;

        // Particles
        this.particles = [];

        // Temporary messages (e.g. Perfect!)
        this.messages = [];

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    setupEventHandlers() {
        if (!this.eventBus) return;

        this.eventBus.on('TARGET_HIT', (data) => {
            if (data.isPerfect) {
                this.addMessage("Perfect! +1 ⚡", data.x, data.y - 40, "#ffd700");
                this.addParticle(data.x, data.y, "#ffd700");
            }
        });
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

        // Smaller margins for more play area
        const topMargin = 85;
        const bottomMargin = 110;
        const playAreaHeight = this.canvas.height - topMargin - bottomMargin;

        // Center pivot in play area
        this.cx = this.canvas.width / 2;
        this.cy = topMargin + playAreaHeight * 0.2;

        // Use more screen width - only 15px padding from edges
        this.maxReach = Math.min(
            (this.canvas.width / 2) - 15,
            playAreaHeight * 0.7
        );

        // Update physics rod lengths to fit screen
        if (this.physics) {
            const rodLength = this.maxReach / 2.1;
            this.physics.r1 = rodLength;
            this.physics.r2 = rodLength;
        }
    }

    getCenter() {
        return { x: this.cx, y: this.cy };
    }

    getPlayBounds() {
        return {
            left: -this.maxReach + 30,
            right: this.maxReach - 30,
            top: -30,
            bottom: this.canvas.height - this.cy - this.bottomMargin - 40
        };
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

    setLevelTimerProgress(progress) {
        this.levelTimerProgress = progress;
        // Update SVG ring in HTML
        const ring = document.getElementById('timerRing');
        if (ring) {
            const offset = 283 * (1 - progress);
            ring.style.strokeDashoffset = offset;

            // Color based on progress
            if (progress > 0.5) {
                ring.style.stroke = '#00d9a0';
            } else if (progress > 0.2) {
                ring.style.stroke = '#facc15';
            } else {
                ring.style.stroke = '#ff6b6b';
            }
        }
    }

    setChargeLevel(level) {
        this.chargeLevel = level;
    }

    setPowerupCharges(charges) {
        this.powerupCharges = charges;
    }

    setShowPowerup(show) {
        this.showPowerup = show;
    }

    clearTrail() {
        this.trail = [];
    }

    addParticle(x, y, color) {
        for (let i = 0; i < 25; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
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
            p.life -= 0.025;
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

        // Draw powerup button at pivot
        if (this.showPowerup) {
            this.drawPowerupButton();
        }

        // Draw particles
        this.drawParticles();

        // Draw messages
        this.drawMessages();

        ctx.restore();

        this.updateParticles();
        this.updateMessages();
    }

    drawTarget() {
        const { ctx, target, theme } = this;
        this.targetPulse += 0.05;
        const pulseSize = Math.sin(this.targetPulse) * 4;

        // Timer ring around target
        const timerColor = this.getTimerColor();
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.r + 6, -Math.PI / 2,
            -Math.PI / 2 + (Math.PI * 2 * this.timerProgress));
        ctx.strokeStyle = timerColor;
        ctx.lineWidth = 3;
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
        ctx.arc(target.x, target.y, target.r - 8, 0, Math.PI * 2);
        ctx.fillStyle = `${theme.accent}33`;
        ctx.fill();

        // Text
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HIT', target.x, target.y);
    }

    getTimerColor() {
        if (this.timerProgress > 0.5) return '#4ade80';
        if (this.timerProgress > 0.2) return '#facc15';
        return '#ef4444';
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

        // Rods
        ctx.strokeStyle = theme.pendulum;
        ctx.lineWidth = 3;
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

        // Glow when dragging
        if (isDragging) {
            ctx.shadowBlur = 15;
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
        ctx.shadowBlur = 12;
        ctx.shadowColor = theme.glow;
        ctx.beginPath();
        ctx.arc(x2, y2, bob2Radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Pivot point
        ctx.fillStyle = '#555';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawPowerupButton() {
        const { ctx, theme } = this;
        const radius = 22;
        const hasCharges = this.powerupCharges > 0;

        // Background
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fillStyle = hasCharges ? 'rgba(0, 217, 160, 0.2)' : 'rgba(50, 50, 50, 0.5)';
        ctx.fill();

        // Border
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = hasCharges ? '#00d9a0' : '#444';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Icon
        ctx.fillStyle = hasCharges ? '#00d9a0' : '#666';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', 0, -2);

        // Charge count
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(this.powerupCharges.toString(), 0, 10);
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

    addMessage(text, x, y, color) {
        if (!this.messages) this.messages = [];
        this.messages.push({
            text, x, y,
            color,
            life: 1.0,
            vy: -1.5 // Float up speed
        });
    }

    updateMessages() {
        if (!this.messages) return;
        for (let i = this.messages.length - 1; i >= 0; i--) {
            const m = this.messages[i];
            m.y += m.vy;
            m.life -= 0.02;
            if (m.life <= 0) {
                this.messages.splice(i, 1);
            }
        }
    }

    drawMessages() {
        if (!this.messages) return;
        const { ctx } = this;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 16px sans-serif';

        for (const m of this.messages) {
            ctx.globalAlpha = Math.min(1, m.life);

            // Text shadow/glow
            ctx.shadowBlur = 4;
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.fillStyle = m.color;
            ctx.fillText(m.text, m.x, m.y);

            ctx.shadowBlur = 0;
        }

        ctx.restore();
    }
}
