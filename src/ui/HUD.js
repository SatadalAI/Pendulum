import { Events } from '../core/EventBus.js';

/**
 * HUD - Heads Up Display with timer ring integration
 */
export class HUD {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.elements = {};
        this.isActive = false;

        this.createElements();
        this.setupListeners();
    }

    createElements() {
        // HUD Container
        const hud = document.createElement('div');
        hud.id = 'game-hud';
        hud.className = 'game-hud';
        hud.innerHTML = `
            <div class="stat-box">
                <div class="stat-label">LVL</div>
                <div class="stat-value" id="levelVal">1</div>
            </div>
            <div class="stat-box">
                <div class="stat-label">STREAK</div>
                <div class="stat-value" id="streakVal">0/10</div>
            </div>
            <div class="stat-box" id="throwsBox">
                <div class="stat-label">THROWS</div>
                <div class="stat-value" id="throwsVal">∞</div>
            </div>
            <div class="stat-box miss-box">
                <div class="stat-label">MISS</div>
                <div class="stat-value" id="missVal">0/3</div>
            </div>
        `;
        document.body.appendChild(hud);

        // Game over overlay
        const overlay = document.createElement('div');
        overlay.id = 'game-overlay';
        overlay.className = 'game-overlay hidden';
        overlay.innerHTML = `
            <div class="overlay-content">
                <h1 id="overlayTitle">GAME OVER</h1>
                <p id="overlayMessage">Final Streak: 0</p>
                <button id="restartBtn" class="restart-btn">Play Again</button>
            </div>
        `;
        document.body.appendChild(overlay);

        this.elements = {
            hud,
            level: document.getElementById('levelVal'),
            streak: document.getElementById('streakVal'),
            throws: document.getElementById('throwsVal'),
            throwsBox: document.getElementById('throwsBox'),
            miss: document.getElementById('missVal'),
            timerRing: document.getElementById('timerRing'),
            overlay: overlay,
            overlayTitle: document.getElementById('overlayTitle'),
            overlayMessage: document.getElementById('overlayMessage'),
            restartBtn: document.getElementById('restartBtn')
        };
    }

    setupListeners() {
        this.eventBus.on(Events.SCORE_UPDATE, (data) => {
            this.updateStreak(data.levelStreak);
            this.updateThrows(data.throws);
            this.updateMisses(data.consecutiveMisses);
        });

        this.eventBus.on(Events.LEVEL_UP, (data) => {
            this.updateLevel(data.level);
            this.vibrate(50); // Short vibrate on level up
        });

        this.eventBus.on(Events.TARGET_HIT, () => {
            this.vibrate(30); // Quick feedback on hit
        });

        this.eventBus.on(Events.TARGET_MISS, () => {
            this.vibrate([50, 30, 50]); // Double pulse on miss
        });

        this.eventBus.on(Events.GAME_START, () => {
            this.show();
            this.hideOverlay();
            // Reset all HUD values
            this.updateLevel(1);
            this.updateStreak(0);
            this.updateMisses(0);
            this.updateThrows(Infinity);
        });

        this.eventBus.on(Events.GAME_STOP, () => this.hide());

        this.eventBus.on(Events.GAME_OVER, (data) => {
            const message = data.message || `Final Streak: ${data.finalStreak}`;
            this.showOverlay('GAME OVER', message);
            this.vibrate([100, 50, 100, 50, 100]); // Strong vibration on game over
        });

        this.eventBus.on(Events.GAME_VICTORY, () => {
            this.showOverlay('🎉 VICTORY! 🎉', 'You completed all levels!');
            this.vibrate([50, 30, 50, 30, 50, 30, 100]); // Celebration pattern
        });
    }

    vibrate(pattern) {
        if (navigator.vibrate) {
            navigator.vibrate(pattern);
        }
    }

    updateLevel(level) {
        this.elements.level.textContent = level;
    }

    updateStreak(levelStreak) {
        this.elements.streak.textContent = `${levelStreak}/10`;
    }

    updateThrows(throws) {
        if (throws === Infinity) {
            this.elements.throws.textContent = '∞';
            this.elements.throwsBox.classList.remove('limited');
        } else {
            this.elements.throws.textContent = throws;
            this.elements.throwsBox.classList.add('limited');
            if (throws <= 1) {
                this.elements.throws.classList.add('danger');
            } else {
                this.elements.throws.classList.remove('danger');
            }
        }
    }

    updateMisses(misses) {
        this.elements.miss.textContent = `${misses}/3`;
        if (misses >= 2) {
            this.elements.miss.classList.add('danger');
        } else {
            this.elements.miss.classList.remove('danger');
        }
    }

    updateLevelTimer(progress) {
        // Update SVG ring via Renderer
    }

    showOverlay(title, message) {
        this.elements.overlayTitle.textContent = title;
        this.elements.overlayMessage.textContent = message;
        this.elements.overlay.classList.remove('hidden');
    }

    hideOverlay() {
        this.elements.overlay.classList.add('hidden');
    }

    show() {
        this.isActive = true;
        this.elements.hud.classList.add('active');
    }

    hide() {
        this.isActive = false;
        this.elements.hud.classList.remove('active');
    }

    getRestartButton() {
        return this.elements.restartBtn;
    }
}
