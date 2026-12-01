// Sparks, chips, embers and floating words. Pure decoration with a job:
// a hit, a pickup and a meal must read the instant they happen.

export class Particles {
  constructor() {
    this.bits = [];
    this.texts = [];
  }

  burst(x, y, color, count = 8, speed = 130) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      this.bits.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.4,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  embers(x, y, count = 1) {
    for (let i = 0; i < count; i++) {
      this.bits.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 6,
        vx: (Math.random() - 0.5) * 14,
        vy: -34 - Math.random() * 30,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.8,
        color: Math.random() < 0.5 ? '#ffb347' : '#ff7847',
        size: 1.6 + Math.random() * 1.8,
      });
    }
  }

  addText(x, y, text, color = '#ffffff') {
    this.texts.push({ x, y, text, color, life: 0, maxLife: 1.15 });
  }

  update(dt) {
    for (const b of this.bits) {
      b.life += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 190 * dt;
    }
    this.bits = this.bits.filter((b) => b.life < b.maxLife);
    for (const t of this.texts) {
      t.life += dt;
      t.y -= 34 * dt;
    }
    this.texts = this.texts.filter((t) => t.life < t.maxLife);
  }

  draw(ctx) {
    for (const b of this.bits) {
      const a = 1 - b.life / b.maxLife;
      ctx.globalAlpha = a;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const a = 1 - t.life / t.maxLife;
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20,16,8,0.75)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
