import Phaser from "phaser";

/**
 * All impact feedback lives here: sparks, dust, rings, shake and flashes.
 * Everything is short-lived and pooled through particle emitters.
 */
export class Effects {
  private readonly scene: Phaser.Scene;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly smoke: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly shards: Phaser.GameObjects.Particles.ParticleEmitter;
  private reducedMotion = false;

  /**
   * Create pooled particle emitters for sparks, smoke and shards.
   *
   * @param scene - Scene that owns the emitters
   */
  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.sparks = scene.add
      .particles(0, 0, "spark", {
        lifespan: { min: 180, max: 420 },
        speed: { min: 90, max: 420 },
        angle: { min: 0, max: 360 },
        scale: { start: 1.1, end: 0 },
        alpha: { start: 1, end: 0 },
        gravityY: 620,
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(70);

    this.smoke = scene.add
      .particles(0, 0, "glow", {
        lifespan: { min: 400, max: 900 },
        speed: { min: 10, max: 90 },
        angle: { min: 200, max: 340 },
        scale: { start: 0.9, end: 2.2 },
        alpha: { start: 0.5, end: 0 },
        emitting: false,
      })
      .setDepth(68);

    this.shards = scene.add
      .particles(0, 0, "shard", {
        lifespan: { min: 300, max: 700 },
        speed: { min: 120, max: 380 },
        angle: { min: 190, max: 350 },
        scale: { start: 1, end: 0.2 },
        alpha: { start: 1, end: 0 },
        gravityY: 900,
        rotate: { min: 0, max: 360 },
        emitting: false,
      })
      .setDepth(69);
  }

/**
 * Enable the accessibility mode: flashes and squash are skipped, particles still play.
 *
 * @param value - True to reduce motion-heavy feedback
 */
  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

/**
 * Burst sparks and smoke at a landed hit; heavy hits also throw shards.
 *
 * @param x - World X of the impact
 * @param y - World Y of the impact
 * @param color - Attacker's accent colour as an integer
 * @param heavy - True for high-damage moves and supers
 */
  hit(x: number, y: number, color: number, heavy: boolean): void {
    this.sparks.setParticleTint(color);
    this.sparks.explode(heavy ? 22 : 12, x, y);
    this.smoke.setParticleTint(color);
    this.smoke.explode(heavy ? 5 : 2, x, y);
    if (heavy) {
      this.shards.setParticleTint(0xffffff);
      this.shards.explode(6, x, y);
    }
  }

/**
 * Small blue spark spray for a blocked hit.
 *
 * @param x - World X of the guard
 * @param y - World Y of the guard
 */
  block(x: number, y: number): void {
    this.sparks.setParticleTint(0x9fd8ff);
    this.sparks.explode(8, x, y);
  }

/**
 * Puff of floor dust for landings and dashes.
 *
 * @param x - World X of the contact point
 * @param y - World Y of the contact point
 */
  dust(x: number, y: number): void {
    this.smoke.setParticleTint(0x8a8a9a);
    this.smoke.explode(5, x, y);
  }

/**
 * Emit a brief spark trail behind a moving projectile.
 *
 * @param x - World X of the projectile
 * @param y - World Y of the projectile
 * @param color - Projectile tint as an integer
 */
  trail(x: number, y: number, color: number): void {
    this.sparks.setParticleTint(color);
    this.sparks.explode(2, x, y);
  }

/**
 * Generic combined spark/smoke explosion for knockdowns and special finishers.
 *
 * @param x - World X of the burst
 * @param y - World Y of the burst
 * @param color - Tint as an integer
 * @param [count=26] - Number of sparks to emit
 */
  burst(x: number, y: number, color: number, count = 26): void {
    this.sparks.setParticleTint(color);
    this.sparks.explode(count, x, y);
    this.smoke.setParticleTint(color);
    this.smoke.explode(6, x, y);
  }

/**
 * Expanding additive ring, used to punctuate super impacts.
 *
 * @param x - World X of the ring centre
 * @param y - World Y of the ring centre
 * @param color - Stroke colour as an integer
 * @param [radius=90] - Final radius in pixels
 * @param [duration=320] - Expansion time in ms
 */
  ring(x: number, y: number, color: number, radius = 90, duration = 320): void {
    const circle = this.scene.add.circle(x, y, 12, color, 0);
    circle.setStrokeStyle(4, color, 0.9);
    circle.setDepth(72);
    circle.setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: circle,
      radius,
      alpha: 0,
      duration,
      ease: "Cubic.easeOut",
      onComplete: () => circle.destroy(),
    });
  }

  /** Float the damage amount up and fade it — a tier-appropriate number pop. */
  popDamage(x: number, y: number, amount: number, color: number, heavy: boolean): void {
    const text = this.scene.add
      .text(x, y, String(Math.max(1, Math.round(amount))), {
        fontFamily: "Arial Black, Impact, sans-serif",
        fontSize: heavy ? "30px" : "20px",
        fontStyle: "bold",
        color: heavy ? "#fff3d6" : "#ffffff",
        stroke: "#140a04",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(78);
    text.setTint(color);

    if (this.reducedMotion) {
      text.setAlpha(0.9);
      this.scene.tweens.add({
        targets: text,
        alpha: 0,
        duration: 360,
        onComplete: () => text.destroy(),
      });
      return;
    }

    text.setScale(0.7);
    this.scene.tweens.add({
      targets: text,
      scale: 1,
      duration: 180,
      ease: "Back.easeOut",
    });
    this.scene.tweens.add({
      targets: text,
      y: y - (heavy ? 64 : 42),
      alpha: 0,
      delay: 130,
      duration: heavy ? 500 : 380,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy(),
    });
  }

/**
 * Apply Phaser's built-in camera shake. Skipped when reduced motion is enabled.
 *
 * @param [intensity=0.006] - Shake intensity as a fraction of the viewport
 * @param [duration=140] - Shake duration in ms
 */
  shake(intensity = 0.006, duration = 140): void {
    if (this.reducedMotion) {
      this.scene.cameras.main.shake(duration * 0.5, intensity * 0.25);
      return;
    }
    this.scene.cameras.main.shake(duration, intensity);
  }

/**
 * Brief full-screen colour flash. Skipped when reduced motion is enabled.
 *
 * @param [color=0xffffff] - Flash colour as an integer
 * @param [duration=90] - Flash duration in ms
 * @param [alpha=0.75] - Peak opacity
 */
  flash(color = 0xffffff, duration = 90, alpha = 0.75): void {
    if (this.reducedMotion) return;
    this.scene.cameras.main.flash(duration, (color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff, false, undefined, alpha);
  }
}

/**
 * Convert a CSS hex colour string to the integer Phaser tint APIs expect.
 *
 * @param hex - Colour such as "#ff6a13"
 * @returns Packed RGB integer
 */
export function toInt(hex: string): number {
  return Phaser.Display.Color.HexStringToColor(hex).color;
}
