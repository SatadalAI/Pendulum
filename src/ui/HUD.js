import { Events } from '../core/EventBus.js';

/**
 * HUD - Heads Up Display with animated overlays and announcements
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

        // Level Effect Banner (below HUD)
        const effectBanner = document.createElement('div');
        effectBanner.id = 'effect-banner';
        effectBanner.className = 'effect-banner';
        effectBanner.innerHTML = `
            <span id="effectIcon">⚡</span>
            <span id="effectText">Level Effect</span>
        `;
        document.body.appendChild(effectBanner);

        // Powerup Announcement
        const powerupAnnounce = document.createElement('div');
        powerupAnnounce.id = 'powerup-announce';
        powerupAnnounce.className = 'powerup-announce';
        powerupAnnounce.innerHTML = `
            <span class="powerup-icon" id="powerupAnnounceIcon">🕐</span>
            <span class="powerup-name" id="powerupAnnounceName">Time Freeze!</span>
        `;
        document.body.appendChild(powerupAnnounce);

        // Level Up Popup (with tap to continue)
        const levelUpPopup = document.createElement('div');
        levelUpPopup.id = 'level-up-popup';
        levelUpPopup.className = 'level-up-popup';
        levelUpPopup.innerHTML = `
            <h2>🚀 LEVEL UP!</h2>
            <div class="level-num" id="levelUpNum">2</div>
            <div class="level-effect" id="levelUpEffect">Wind Gusts</div>
            <p class="tap-hint">Tap to continue</p>
        `;
        document.body.appendChild(levelUpPopup);

        // Game over overlay
        const overlay = document.createElement('div');
        overlay.id = 'game-overlay';
        overlay.className = 'game-overlay hidden';
        overlay.innerHTML = `
            <div class="overlay-content" id="overlayContent">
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
            effectBanner,
            effectIcon: document.getElementById('effectIcon'),
            effectText: document.getElementById('effectText'),
            powerupAnnounce,
            powerupAnnounceIcon: document.getElementById('powerupAnnounceIcon'),
            powerupAnnounceName: document.getElementById('powerupAnnounceName'),
            levelUpPopup,
            levelUpNum: document.getElementById('levelUpNum'),
            levelUpEffect: document.getElementById('levelUpEffect'),
            overlay,
            overlayContent: document.getElementById('overlayContent'),
            overlayTitle: document.getElementById('overlayTitle'),
            overlayMessage: document.getElementById('overlayMessage'),
            restartBtn: document.getElementById('restartBtn')
        };

        // Level up tap handler
        levelUpPopup.addEventListener('click', () => {
            this.hideLevelUpPopup();
        });
        levelUpPopup.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.hideLevelUpPopup();
        });
    }

    setupListeners() {
        this.eventBus.on(Events.SCORE_UPDATE, (data) => {
            this.updateStreak(data.levelStreak);
            this.updateThrows(data.throws);
            this.updateMisses(data.consecutiveMisses);
        });

        this.eventBus.on(Events.LEVEL_UP, (data) => {
            this.updateLevel(data.level);
            this.showLevelUpPopup(data.level, data.effectDesc);
            this.vibrate(50);
        });

        this.eventBus.on(Events.LEVEL_CHANGE, (data) => {
            this.showLevelEffect(data.config);
        });

        this.eventBus.on(Events.POWERUP_ACTIVATED, (data) => {
            this.announcePowerup(data.icon, data.name);
            this.vibrate(40);
        });

        this.eventBus.on(Events.TARGET_HIT, () => {
            this.vibrate(30);
        });

        this.eventBus.on(Events.TARGET_MISS, () => {
            this.vibrate([50, 30, 50]);
        });

        this.eventBus.on(Events.GAME_START, (data) => {
            this.show();
            this.hideOverlay();
            this.updateLevel(1);
            this.updateStreak(0);
            this.updateMisses(0);
            this.updateThrows(Infinity);
        });

        this.eventBus.on(Events.GAME_STOP, () => {
            this.hide();
            this.hideLevelEffect();
        });

        this.eventBus.on(Events.GAME_OVER, (data) => {
            const message = data.message || `Final Streak: ${data.finalStreak || 0}`;
            this.showOverlay('GAME OVER', message, 'game-over');
            this.vibrate([100, 50, 100, 50, 100]);
            this.hideLevelEffect();
        });

        this.eventBus.on(Events.GAME_VICTORY, () => {
            this.showOverlay('🎉 VICTORY! 🎉', 'You completed all levels!', 'victory');
            this.vibrate([50, 30, 50, 30, 50, 30, 100]);
            this.hideLevelEffect();
        });
    }

    vibrate(pattern) {
        if (navigator.vibrate) {
            navigator.vibrate(pattern);
        }
    }

    showLevelEffect(config) {
        const effectIcons = {
            'iceMelting': '❄️',
            'windGusts': '💨',
            'elasticity': '🔄',
            'magnetPull': '🧲',
            'gravityToggle': '🔀'
        };

        this.elements.effectIcon.textContent = effectIcons[config.effect] || '⚡';
        this.elements.effectText.textContent = config.effectDesc || config.effect;
        this.elements.effectBanner.classList.add('show');
    }

    hideLevelEffect() {
        this.elements.effectBanner.classList.remove('show');
    }

    announcePowerup(icon, name) {
        this.elements.powerupAnnounceIcon.textContent = icon;
        this.elements.powerupAnnounceName.textContent = name + '!';
        this.elements.powerupAnnounce.classList.remove('show');
        void this.elements.powerupAnnounce.offsetWidth;
        this.elements.powerupAnnounce.classList.add('show');

        setTimeout(() => {
            this.elements.powerupAnnounce.classList.remove('show');
        }, 2000);
    }

    showLevelUpPopup(level, effectDesc) {
        this.elements.levelUpNum.textContent = level;
        this.elements.levelUpEffect.textContent = effectDesc || 'New Challenge!';
        this.elements.levelUpPopup.classList.remove('show');
        void this.elements.levelUpPopup.offsetWidth;
        this.elements.levelUpPopup.classList.add('show');

        // Emit pause event
        this.eventBus.emit('game:pause', {});
    }

    hideLevelUpPopup() {
        this.elements.levelUpPopup.classList.remove('show');
        // Emit resume event
        this.eventBus.emit('game:resume', {});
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
            this.elements.throws.classList.remove('danger');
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

    showOverlay(title, message, type = '') {
        this.elements.overlayTitle.textContent = title;
        this.elements.overlayMessage.textContent = message;
        this.elements.overlayContent.className = 'overlay-content ' + type;
        this.elements.overlay.classList.remove('hidden');

        requestAnimationFrame(() => {
            this.elements.overlay.classList.add('show');
        });
    }

    hideOverlay() {
        this.elements.overlay.classList.remove('show');
        setTimeout(() => {
            this.elements.overlay.classList.add('hidden');
        }, 300);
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
