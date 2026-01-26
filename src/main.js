// Main Application Entry Point
import { EventBus, Events } from './core/EventBus.js';
import { PhysicsEngine } from './core/PhysicsEngine.js';
import { Renderer } from './core/Renderer.js';
import { InputManager } from './core/InputManager.js';
import { LevelManager } from './game/LevelManager.js';
import { ScoreManager } from './game/ScoreManager.js';
import { ParticleSystem } from './game/ParticleSystem.js';
import { PowerupManager } from './game/PowerupManager.js';
import { ThemeManager } from './ui/ThemeManager.js';
import { LeaderboardManager } from './core/LeaderboardManager.js';
import { LeaderboardUI } from './ui/LeaderboardUI.js';
import { HUD } from './ui/HUD.js';
import { GAME, LEVELS } from './config/constants.js';

// Supabase Config
const SB_URL = 'https://bmvghhknhpoixiumoxpk.supabase.co';
const SB_KEY = 'sb_publishable_GdUJPgbsVBn_OuFF_iURog_YY7fr4d7';

class PendulumGame {
    constructor() {
        this.eventBus = new EventBus();
        this.canvas = document.getElementById('canvas');

        // Core modules
        this.physics = new PhysicsEngine(this.eventBus);
        this.renderer = new Renderer(this.canvas, this.physics, this.eventBus);
        this.input = new InputManager(this.canvas, this.physics, this.eventBus);

        // Game logic
        this.levelManager = new LevelManager(this.physics, this.eventBus);
        this.scoreManager = new ScoreManager(this.eventBus);
        this.particles = new ParticleSystem(this.renderer);
        this.powerupManager = new PowerupManager(this.physics, this.levelManager, this.scoreManager, this.eventBus);

        // UI
        this.themeManager = new ThemeManager(this.renderer, this.eventBus);
        this.hud = new HUD(this.eventBus);

        // Leaderboard
        this.leaderboardManager = new LeaderboardManager(this.eventBus, SB_URL, SB_KEY);
        this.leaderboardUI = new LeaderboardUI(this.leaderboardManager);

        this.lastTime = 0;
        this.isRunning = false;
        this.isPaused = false;

        this.setupUI();
        this.setupEventHandlers();
        this.updateBounds();
    }

    setupUI() {
        const center = this.renderer.getCenter();
        this.input.setCenter(center.x, center.y);

        window.addEventListener('resize', () => {
            const newCenter = this.renderer.getCenter();
            this.input.setCenter(newCenter.x, newCenter.y);
            this.updateBounds();
        });

        const gameBtn = document.getElementById('game-btn');

        gameBtn.addEventListener('click', () => {
            if (this.levelManager.isGameActive) {
                this.stopGame();
                gameBtn.textContent = 'Start';
                gameBtn.classList.remove('active');
            } else {
                this.startGame();
                gameBtn.textContent = 'Stop';
                gameBtn.classList.add('active');
            }
        });

        this.hud.getRestartButton().addEventListener('click', () => {
            this.startGame();
            document.getElementById('game-btn').textContent = 'Stop';
            document.getElementById('game-btn').classList.add('active');
        });

        // Show leaderboard on start
        setTimeout(() => {
            this.leaderboardUI.showLeaderboard();
        }, 1000);

        // Powerup click on canvas (pivot area)
        this.canvas.addEventListener('click', (e) => {
            if (!this.levelManager.isGameActive) return;

            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left - this.renderer.cx;
            const y = e.clientY - rect.top - this.renderer.cy;
            const dist = Math.sqrt(x * x + y * y);

            // Click within powerup button radius
            if (dist < 25) {
                this.eventBus.emit(Events.POWERUP_USE, {});
            }
        });
    }

    updateBounds() {
        const bounds = this.renderer.getPlayBounds();
        this.levelManager.setBounds(bounds);
    }

    setupEventHandlers() {
        this.eventBus.on(Events.TARGET_HIT, (data) => {
            this.particles.createHitEffect(data.x, data.y, this.themeManager.getTheme());
            this.renderer.clearTrail();
        });

        this.eventBus.on(Events.TARGET_MISS, () => {
            const target = this.levelManager.getTarget();
            this.particles.createMissEffect(target.x, target.y);
        });

        this.eventBus.on(Events.LEVEL_UP, (data) => {
            const config = LEVELS.find(l => l.id === data.level);
            if (config) {
                this.themeManager.setTheme(config.theme);
                this.scoreManager.setThrowsForLevel(config);
            }
        });

        this.eventBus.on(Events.LEVEL_CHANGE, (data) => {
            this.themeManager.setTheme(data.config.theme);
            this.scoreManager.setThrowsForLevel(data.config);
        });

        this.eventBus.on(Events.SCORE_UPDATE, (data) => {
            this.renderer.setPowerupCharges(data.powerupCharges);
        });

        this.eventBus.on(Events.GAME_START, () => {
            this.renderer.setShowPowerup(true);
            this.leaderboardUI.hideLeaderboard();
        });

        this.eventBus.on(Events.GAME_OVER, (data) => {
            this.levelManager.stopGame();
            this.renderer.setShowPowerup(false);
            document.getElementById('game-btn').textContent = 'Start';
            document.getElementById('game-btn').classList.remove('active');

            // Submit score stats (from data or scoreManager backup)
            const stats = {
                streak: data.finalStreak || this.scoreManager.streak,
                maxStreak: data.maxStreak || this.scoreManager.maxStreak,
                totalHits: data.totalHits || this.scoreManager.totalHits,
                timeElapsed: null // DNF
            };
            this.leaderboardManager.submitScore(stats);

            // Show leaderboard after a delay
            setTimeout(() => {
                this.leaderboardUI.showLeaderboard();
            }, 2000);
        });

        this.eventBus.on(Events.GAME_VICTORY, () => {
            this.levelManager.stopGame();
            this.renderer.setShowPowerup(false);
            document.getElementById('game-btn').textContent = 'Start';
            document.getElementById('game-btn').classList.remove('active');

            // Submit complete stats
            this.leaderboardManager.submitScore(this.scoreManager.getStats());

            setTimeout(() => {
                this.leaderboardUI.showLeaderboard();
            }, 2000);
        });

        this.eventBus.on(Events.DRAG_START, () => {
            this.renderer.clearTrail();
        });

        // Pause/Resume for level up
        this.eventBus.on('game:pause', () => {
            this.isPaused = true;
        });

        this.eventBus.on('game:resume', () => {
            this.isPaused = false;
        });
    }

    startGame() {
        this.updateBounds();
        this.levelManager.startGame();
        const config = this.levelManager.getLevelConfig();
        this.themeManager.setTheme(config.theme);
        this.scoreManager.setThrowsForLevel(config);
    }

    stopGame() {
        this.levelManager.stopGame();
        this.physics.ballSizeMultiplier = 1.0;
        this.renderer.setShowPowerup(false);
    }

    update(deltaTime) {
        // Skip physics and game updates when paused (level up screen)
        if (this.isPaused) {
            this.renderer.setTarget(this.levelManager.getTarget());
            return;
        }

        this.physics.update(deltaTime);
        this.levelManager.update(deltaTime);

        this.renderer.setTarget(this.levelManager.getTarget());
        this.renderer.setTimerProgress(this.levelManager.getTimerProgress());
        this.renderer.setLevelTimerProgress(this.levelManager.getLevelTimeProgress());

        if (!this.input.isDraggingBob()) {
            const { x2, y2 } = this.physics.getBobPositions();
            const bobRadius = this.physics.getEffectiveBallRadius(GAME.BOB_BASE_RADIUS + this.physics.m2);
            this.levelManager.checkCollision(x2, y2, bobRadius);
        }

        this.applyLevelEffects(deltaTime);
    }

    applyLevelEffects(deltaTime) {
        const config = this.levelManager.getLevelConfig();
        const effectState = this.levelManager.getEffectState();

        // Intensity ramps up from 1.0 to 2.5 as level progresses
        // getLevelTimeProgress() returns 1.0 (start) -> 0.0 (end)
        const remaining = this.levelManager.getLevelTimeProgress();
        const elapsed = 1.0 - remaining;
        const intensity = 1.0 + (elapsed * 1.5);

        switch (config.effect) {
            case 'iceMelting':
                // Melt faster near end
                const meltRate = 0.9 * intensity;
                this.physics.ballSizeMultiplier = Math.max(
                    0.1,
                    this.physics.ballSizeMultiplier - (meltRate / GAME.LEVEL_TIMEOUT) * deltaTime
                );
                break;

            case 'windGusts':
                // More frequent and stronger gusts
                if (Math.random() < 0.01 * intensity) {
                    const windForce = (Math.random() - 0.5) * 0.02 * intensity;
                    this.physics.a2_v += windForce;
                    this.physics.a1_v += windForce * 0.3;
                }
                break;

            case 'magnetPull':
                const pullStrength = 0.0005 * intensity;
                const directions = [
                    { a1: -pullStrength, a2: 0 },
                    { a1: 0, a2: pullStrength },
                    { a1: pullStrength, a2: 0 },
                    { a1: 0, a2: -pullStrength }
                ];
                const dir = directions[effectState.magnetDirection];
                this.physics.a1_v += dir.a1;
                this.physics.a2_v += dir.a2;
                break;

            case 'gravityToggle':
                // Toggle frequency increases
                const baseInterval = 3000;
                const interval = baseInterval / intensity;
                const now = Date.now();

                if (now - effectState.lastToggleTime >= interval) {
                    effectState.gravityToggleInward = !effectState.gravityToggleInward;
                    effectState.lastToggleTime = now;
                }

                const force = effectState.gravityToggleInward ? 0.0003 : -0.0003;
                this.physics.a2_v += force * intensity;
                break;
        }
    }

    render() {
        this.renderer.draw(this.input.isDraggingBob());
    }

    loop(currentTime) {
        if (!this.lastTime) this.lastTime = currentTime;

        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        // Fixed timestep accumulator
        this.accumulator += deltaTime;

        // Cap accumulator to prevent spiral of death if lag is huge
        if (this.accumulator > 200) this.accumulator = 200;

        const fixedStep = 16.667; // ~60 FPS (1000/60)

        // Consume accumulator in fixed steps
        while (this.accumulator >= fixedStep) {
            this.update(fixedStep);
            this.accumulator -= fixedStep;
        }

        // Render every frame (with optional interpolation in future)
        this.render();

        requestAnimationFrame((t) => this.loop(t));
    }

    start() {
        this.isRunning = true;
        this.accumulator = 0;
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const game = new PendulumGame();
    game.start();
});
