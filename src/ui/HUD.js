import { Events } from '../core/EventBus.js';

/**
 * HUD - Heads Up Display for game stats with powerup button and miss counter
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
                <div class="stat-label">LEVEL</div>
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

        // Powerup button
        const powerupBtn = document.createElement('button');
        powerupBtn.id = 'powerup-btn';
        powerupBtn.className = 'powerup-btn';
        powerupBtn.innerHTML = `<span id="powerupIcon">⚡</span><span id="powerupCharges">5</span>`;
        document.body.appendChild(powerupBtn);

        // Charge indicator
        const chargeBar = document.createElement('div');
        chargeBar.id = 'charge-bar';
        chargeBar.className = 'charge-bar';
        chargeBar.innerHTML = `<div class="charge-fill" id="chargeFill"></div>`;
        document.body.appendChild(chargeBar);

        // Level timer bar (5 min countdown)
        const levelTimerBar = document.createElement('div');
        levelTimerBar.id = 'level-timer-bar';
        levelTimerBar.className = 'level-timer-bar';
        levelTimerBar.innerHTML = `<div class="level-timer-fill" id="levelTimerFill"></div>`;
        document.body.appendChild(levelTimerBar);

        // Game over / Victory overlay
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
            powerupBtn: powerupBtn,
            powerupCharges: document.getElementById('powerupCharges'),
            chargeFill: document.getElementById('chargeFill'),
            chargeBar: chargeBar,
            levelTimerFill: document.getElementById('levelTimerFill'),
            levelTimerBar: levelTimerBar,
            overlay: overlay,
            overlayTitle: document.getElementById('overlayTitle'),
            overlayMessage: document.getElementById('overlayMessage'),
            restartBtn: document.getElementById('restartBtn')
        };

        // Powerup button click
        powerupBtn.addEventListener('click', () => {
            this.eventBus.emit(Events.POWERUP_USE, {});
        });
    }

    setupListeners() {
        this.eventBus.on(Events.SCORE_UPDATE, (data) => {
            this.updateStreak(data.levelStreak);
            this.updateThrows(data.throws);
            this.updateMisses(data.consecutiveMisses);
            this.updatePowerupCharges(data.powerupCharges);
        });

        this.eventBus.on(Events.LEVEL_UP, (data) => {
            this.updateLevel(data.level);
        });

        this.eventBus.on(Events.DRAG_MOVE, (data) => {
            this.updateChargeBar(data.chargeLevel || 0);
        });

        this.eventBus.on(Events.DRAG_END, () => {
            this.updateChargeBar(0);
        });

        this.eventBus.on(Events.GAME_START, () => {
            this.show();
            this.hideOverlay();
            this.updateMisses(0);
        });

        this.eventBus.on(Events.GAME_STOP, () => this.hide());

        this.eventBus.on(Events.GAME_OVER, (data) => {
            const message = data.message || `Final Streak: ${data.finalStreak}`;
            this.showOverlay('GAME OVER', message);
        });

        this.eventBus.on(Events.GAME_VICTORY, () => {
            this.showOverlay('🎉 VICTORY! 🎉', 'You completed all levels!');
        });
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

    updatePowerupCharges(charges) {
        this.elements.powerupCharges.textContent = charges;
        this.elements.powerupBtn.classList.toggle('has-charges', charges > 0);
    }

    updateChargeBar(level) {
        if (level > 0) {
            this.elements.chargeBar.classList.add('visible');
            this.elements.chargeFill.style.width = `${level * 100}%`;
        } else {
            this.elements.chargeBar.classList.remove('visible');
        }
    }

    updateLevelTimer(progress) {
        this.elements.levelTimerFill.style.width = `${progress * 100}%`;

        // Color based on time remaining
        if (progress > 0.5) {
            this.elements.levelTimerFill.style.backgroundColor = '#4ade80';
        } else if (progress > 0.2) {
            this.elements.levelTimerFill.style.backgroundColor = '#facc15';
        } else {
            this.elements.levelTimerFill.style.backgroundColor = '#ef4444';
        }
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
        this.elements.powerupBtn.classList.add('active');
        this.elements.levelTimerBar.classList.add('active');
    }

    hide() {
        this.isActive = false;
        this.elements.hud.classList.remove('active');
        this.elements.powerupBtn.classList.remove('active');
        this.elements.levelTimerBar.classList.remove('active');
    }

    getRestartButton() {
        return this.elements.restartBtn;
    }
}
