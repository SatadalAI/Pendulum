/**
 * ParticleSystem - Visual effects for hits, misses, and ambient effects
 */
export class ParticleSystem {
    constructor(renderer) {
        this.renderer = renderer;
    }

    createExplosion(x, y, color) {
        this.renderer.addParticle(x, y, color);
    }

    createHitEffect(x, y, theme) {
        this.createExplosion(x, y, theme.accent);
    }

    createMissEffect(x, y) {
        this.createExplosion(x, y, '#ef4444');
    }
}
