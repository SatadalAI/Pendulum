/**
 * LeaderboardUI - Handles Registration Modal and Score Display
 */
export class LeaderboardUI {
    constructor(leaderboardManager) {
        this.manager = leaderboardManager;
        this.elements = {};

        this.createElements();
        this.checkRegistration();
    }

    createElements() {
        // Registration Modal
        const regModal = document.createElement('div');
        regModal.id = 'reg-modal';
        regModal.className = 'reg-modal hidden';
        regModal.innerHTML = `
            <div class="reg-content">
                <h2>🚀 Pilot Registration</h2>
                <p>Enter your callsign to compete globally</p>
                <input type="text" id="regInput" placeholder="Callsign (3-12 chars)" maxlength="12">
                <button id="regBtn">Register Pilot</button>
            </div>
        `;
        document.body.appendChild(regModal);

        // Leaderboard Overlay (Shown on Start/Game Over)
        const lbOverlay = document.createElement('div');
        lbOverlay.id = 'lb-overlay';
        lbOverlay.className = 'lb-overlay hidden';
        lbOverlay.innerHTML = `
            <div class="lb-content">
                <h3>🏆 TOP PILOTS</h3>
                <div id="lbList" class="lb-list">
                    <div class="lb-loading">Loading data...</div>
                </div>
                <button id="lbCloseBtn">Close</button>
            </div>
        `;
        document.body.appendChild(lbOverlay);

        this.elements = {
            regModal,
            regInput: document.getElementById('regInput'),
            regBtn: document.getElementById('regBtn'),
            lbOverlay,
            lbList: document.getElementById('lbList'),
            lbCloseBtn: document.getElementById('lbCloseBtn')
        };

        // Listeners
        this.elements.regBtn.addEventListener('click', () => this.register());
        this.elements.lbCloseBtn.addEventListener('click', () => this.hideLeaderboard());
    }

    checkRegistration() {
        if (!this.manager.getPlayerName()) {
            this.showRegistration();
        }
    }

    showRegistration() {
        this.elements.regModal.classList.remove('hidden');
        this.elements.regModal.classList.add('show');
    }

    hideRegistration() {
        this.elements.regModal.classList.remove('show');
        setTimeout(() => this.elements.regModal.classList.add('hidden'), 300);
    }

    register() {
        const name = this.elements.regInput.value.trim();
        if (name.length < 3) {
            alert("Callsign too short! (Min 3 chars)");
            return;
        }

        this.manager.setPlayerName(name);
        this.hideRegistration();

        // Show leaderboard after reg
        this.showLeaderboard();
    }

    async showLeaderboard() {
        this.elements.lbOverlay.classList.remove('hidden');
        requestAnimationFrame(() => this.elements.lbOverlay.classList.add('show'));

        this.elements.lbList.innerHTML = '<div class="lb-loading">Loading data...</div>';

        const scores = await this.manager.fetchTopScores();
        this.renderScores(scores);
    }

    renderScores(scores) {
        if (!scores || scores.length === 0) {
            this.elements.lbList.innerHTML = '<div class="lb-empty">No records yet. Be the first!</div>';
            return;
        }

        // Header row
        let html = `
            <div class="lb-header-row">
                <span class="lb-h-rank">Rank</span>
                <span class="lb-h-name">Pilot</span>
                <span class="lb-h-time">Time</span>
                <span class="lb-h-streak">Streak</span>
            </div>
        `;

        scores.forEach((s, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '';
            const rank = medal || (i + 1);
            const isMe = s.player_name === this.manager.getPlayerName() ? 'me' : '';

            // Format time
            let timeStr = "--:--";
            if (s.completion_time) {
                const min = Math.floor(s.completion_time / 60000);
                const sec = Math.floor((s.completion_time % 60000) / 1000);
                timeStr = `${min}:${sec.toString().padStart(2, '0')}`;
            }

            const streak = s.max_streak || s.score || 0; // Fallback to score if old record

            html += `
                <div class="lb-row ${isMe}">
                    <span class="lb-rank">${rank}</span>
                    <span class="lb-name">${this.escape(s.player_name)}</span>
                    <span class="lb-time">${timeStr}</span>
                    <span class="lb-streak">${streak} 🔥</span>
                </div>
            `;
        });

        this.elements.lbList.innerHTML = html;
    }

    hideLeaderboard() {
        this.elements.lbOverlay.classList.remove('show');
        setTimeout(() => this.elements.lbOverlay.classList.add('hidden'), 300);
    }

    escape(str) {
        if (!str) return 'Unknown';
        return str.replace(/[&<>"']/g, function (m) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
            }[m];
        });
    }
}
