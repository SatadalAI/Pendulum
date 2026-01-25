import { THEMES } from '../config/constants.js';
import { Events } from '../core/EventBus.js';

/**
 * ThemeManager - Manages level-based visual themes
 */
export class ThemeManager {
    constructor(renderer, eventBus) {
        this.renderer = renderer;
        this.eventBus = eventBus;
        this.currentTheme = 'space';

        this.setupListeners();
    }

    setupListeners() {
        this.eventBus.on(Events.LEVEL_CHANGE, (data) => {
            this.setTheme(data.config.theme);
        });
    }

    setTheme(themeName) {
        if (THEMES[themeName]) {
            this.currentTheme = themeName;
            this.renderer.setTheme(themeName);
        }
    }

    getTheme() {
        return THEMES[this.currentTheme];
    }

    getThemeName() {
        return this.currentTheme;
    }
}
