/**
 * LeaderboardManager - Handles Supabase connection and score logic
 */
export class LeaderboardManager {
    constructor(eventBus, url, key) {
        this.eventBus = eventBus;

        try {
            this.supabase = window.supabase.createClient(url, key);
            this.isEnabled = true;
        } catch (e) {
            console.error("Supabase init failed:", e);
            this.isEnabled = false;
        }

        this.playerName = localStorage.getItem('pendulum_pilot_name');
        this.topScores = [];
    }

    setPlayerName(name) {
        this.playerName = name;
        localStorage.setItem('pendulum_pilot_name', name);
    }

    getPlayerName() {
        return this.playerName;
    }

    async fetchTopScores() {
        if (!this.isEnabled) return [];

        try {
            // Sort by:
            // 1. Completion Time (ASC, NULLS LAST) - Fastest wins first
            // 2. Max Streak (DESC) - Tiebreaker
            // 3. Total Hits (DESC) - Tiebreaker

            const { data, error } = await this.supabase
                .from('leaderboard')
                .select('*')
                .order('completion_time', { ascending: true, nullsFirst: false })
                .order('max_streak', { ascending: false })
                .order('total_hits', { ascending: false })
                .limit(5);

            if (error) throw error;
            this.topScores = data;
            return data;
        } catch (e) {
            console.warn("Advanced fetch failed, trying legacy fetch...", e);

            // Fallback: Legacy query (just score/streak)
            // This handles case where user hasn't run the new SQL migration yet
            try {
                const { data, error } = await this.supabase
                    .from('leaderboard')
                    .select('*')
                    .order('score', { ascending: false })
                    .limit(5);

                if (!error) {
                    console.error("Schema Mismatch: Please run the SQL migration to add 'total_hits', 'max_streak', 'completion_time' columns.");
                    this.topScores = data;
                    return data;
                }
            } catch (innerE) {
                console.error("Legacy fetch also failed:", innerE);
            }

            return [];
        }
    }

    async submitScore(scoreData) {
        if (!this.isEnabled || !this.playerName) return;

        // scoreData: { streak, maxStreak, totalHits, completionTime }
        // For backwards compatibility/simplicity:
        let payload = {};

        if (typeof scoreData === 'number') {
            payload = {
                player_name: this.playerName,
                score: scoreData,
                max_streak: scoreData
            };
        } else {
            payload = {
                player_name: this.playerName,
                score: scoreData.streak, // Legacy 'score' column
                max_streak: scoreData.maxStreak || 0,
                total_hits: scoreData.totalHits || 0,
                completion_time: scoreData.timeElapsed || null
            };
        }

        try {
            const { error } = await this.supabase
                .from('leaderboard')
                .insert([payload]);

            if (error) throw error;

            // Refresh top scores
            await this.fetchTopScores();

        } catch (e) {
            console.error("Submit score failed:", e);
        }
    }
}
