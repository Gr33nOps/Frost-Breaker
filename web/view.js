export const imageNames = [
  "background",
  "menu background",
  "logo",
  "logo2",
  "Paddle",
  "Brick",
  "Rock",
  "overlay",
  "start",
  "start2",
  "resume",
  "resume2",
  "menu",
  "menu2",
  "play again",
  "play again2",
  "heart",
];
export const sheets = [
  "BallGlint",
  "LavaBallFlicker",
  "LavaPickupPulse",
  "IceBurst",
  "RockChip",
  "LavaBurst",
];

export async function loadImages() {
  const images = {};
  await Promise.all(
    [
      ...imageNames.map((name) => [name, `assets/images/${name}.png`]),
      ...sheets.map((name) => [name, `assets/animations/png/${name}.png`]),
    ].map(
      ([name, path]) =>
        new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => {
            images[name] = image;
            resolve();
          };
          image.onerror = () => reject(new Error(`Could not load ${path}`));
          image.src = path;
        }),
    ),
  );
  return images;
}

export function tileIntroStage(
  level,
  row,
  col,
  isLava,
  introTime,
  introDuration,
) {
  if (!introDuration || introTime >= introDuration) return 4;
  let order = 0;
  if (level === 1 || level === 7) {
    order = Math.hypot((col - 6) / 6, (row - 5.5) / 5.5) / Math.SQRT2;
  } else if (level === 2 || level === 10) {
    order = (row + Math.abs(col - 6) * 0.45) / (11 + 6 * 0.45);
  } else if (level === 3 || level === 9) {
    order =
      ((6 - Math.abs(col - 6)) * 0.65 + row * 0.35) / (6 * 0.65 + 11 * 0.35);
  } else if (level === 4) {
    const ring = Math.min(row, 11 - row, col, 12 - col);
    const angle = (Math.atan2(row - 5.5, col - 6) + Math.PI) / (2 * Math.PI);
    order = (ring + angle * 0.65) / 5.65;
  } else if (level === 5) {
    order = (row + col) / 23;
  } else if (level === 6) {
    order = (11 - row + Math.abs(col - 6) * 0.3) / (11 + 6 * 0.3);
  } else {
    order =
      (col % 2) * 0.25 + (row / 11) * 0.55 + (Math.abs(col - 6) / 6) * 0.2;
  }
  order = Math.max(0, Math.min(1, order));
  if (isLava) order = Math.min(1, order * 0.85 + 0.15);
  const tileDuration = 0.24;
  const delay = order * Math.max(0, introDuration - tileDuration);
  const raw = (introTime - delay) / tileDuration;
  if (raw <= 0) return 0;
  if (raw < 0.26) return 1;
  if (raw < 0.56) return 2;
  if (raw < 0.84) return 3;
  return 4;
}

export class View {
  constructor(canvas, images) {
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.images = images;
    this.mouse = { x: -1, y: -1 };
    this.buttons = [];
  }
  sprite(name, x, y) {
    const image = this.images[name];
    this.ctx.drawImage(
      image,
      Math.round(x - image.width / 2),
      Math.round(y - image.height / 2),
    );
  }
  text(text, x, y, heading = false, color = null) {
    const ctx = this.ctx;
    ctx.font = `${heading ? 60 : 40}px Pixel`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "miter";
    if (heading) {
      ctx.strokeStyle = "#284955";
      ctx.lineWidth = 4;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = color || (heading ? "#edf7f7" : "#bddfe5");
    ctx.fillText(text, x, y);
  }
  button(name, x, y, action) {
    const image = this.images[name],
      inside =
        Math.abs(this.mouse.x - x) < image.width / 2 &&
        Math.abs(this.mouse.y - y) < image.height / 2;
    this.sprite(inside ? name + "2" : name, x, y);
    this.buttons.push({
      x: x - image.width / 2,
      y: y - image.height / 2,
      w: image.width,
      h: image.height,
      action,
    });
  }
  frame(name, x, y, w, h, index, scale = 1) {
    this.ctx.drawImage(
      this.images[name],
      index * w,
      0,
      w,
      h,
      Math.round(x - (w * scale) / 2),
      Math.round(y - (h * scale) / 2),
      w * scale,
      h * scale,
    );
  }
  drawPixelSpark(x, y, primary, accent) {
    const ctx = this.ctx;
    // Crisp 2x2 pixel-art diamond/cross spark centered in a 38x18 brick slot
    const cx = x + 18,
      cy = y + 8;
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 4, cy, 10, 2);
    ctx.fillRect(cx, cy - 4, 2, 10);
    ctx.fillStyle = primary;
    ctx.fillRect(cx - 2, cy - 2, 6, 6);
  }
  drawPixelRevealTile(image, sx, sy, x, y, stage, primary, accent) {
    const ctx = this.ctx;
    if (stage === 1) {
      this.drawPixelSpark(x, y, primary, accent);
      return;
    }
    if (stage === 2) {
      // Exact 1:1 native pixel center slice (22x10) with 2px pixel crystallize brackets
      ctx.drawImage(image, sx + 8, sy + 4, 22, 10, x + 8, y + 4, 22, 10);
      ctx.fillStyle = primary;
      ctx.fillRect(x + 6, y + 4, 2, 10);
      ctx.fillRect(x + 30, y + 4, 2, 10);
      ctx.fillStyle = accent;
      ctx.fillRect(x + 8, y + 2, 22, 2);
      ctx.fillRect(x + 8, y + 14, 22, 2);
      return;
    }
    ctx.drawImage(image, sx, sy, 38, 18, x, y, 38, 18);
    if (stage === 3) {
      // Crisp 2px pixel-art lock-in gleam frame (top & corner highlights)
      ctx.fillStyle = primary;
      ctx.fillRect(x, y, 38, 2);
      ctx.fillRect(x, y + 2, 2, 4);
      ctx.fillRect(x + 36, y + 2, 2, 4);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y + 16, 38, 2);
    }
  }
  draw(game) {
    const ctx = this.ctx;
    this.buttons = [];
    ctx.drawImage(this.images.background, 0, 0);
    if (game.state === "menu") {
      ctx.drawImage(this.images["menu background"], 0, 0);
      this.sprite("logo", 403, 206);
      this.button("start", 400, 350, "start");
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 520, 600);
    ctx.clip();
    for (const brick of game.bricks) {
      if (brick.destroyed) continue;
      const stage = tileIntroStage(
        game.level,
        brick.row ?? Math.round((brick.y - 60) / 20),
        brick.col ?? Math.round(brick.x / 40),
        false,
        game.introTime,
        game.introDuration,
      );
      if (stage === 0) continue;
      const isRock = brick.type === "R";
      const image = this.images[isRock ? "Rock" : "Brick"];
      if (stage === 4) {
        ctx.drawImage(image, brick.x, brick.y);
      } else {
        this.drawPixelRevealTile(
          image,
          0,
          0,
          brick.x,
          brick.y,
          stage,
          isRock ? "#d8e4e8" : "#edf7f7",
          isRock ? "#7d959e" : "#8ee3ef",
        );
      }
    }
    for (const pickup of game.pickups) {
      if (pickup.collected) continue;
      const stage = tileIntroStage(
        game.level,
        pickup.row ?? Math.round((pickup.y - 60) / 20),
        pickup.col ?? Math.round(pickup.x / 40),
        true,
        game.introTime,
        game.introDuration,
      );
      if (stage === 0) continue;
      const frame = Math.floor(game.ball.age / 0.14) % 4;
      if (stage === 4) {
        this.frame("LavaPickupPulse", pickup.x + 19, pickup.y + 9, 38, 18, frame);
      } else {
        this.drawPixelRevealTile(
          this.images.LavaPickupPulse,
          frame * 38,
          0,
          pickup.x,
          pickup.y,
          stage,
          "#ffd06b",
          "#ef5d34",
        );
      }
    }
    for (const dot of game.trail) {
      ctx.globalAlpha = 1 - dot.age / 0.16;
      ctx.fillStyle = dot.age < 0.06 ? "#ffd06b" : "#ef5d34";
      const size = dot.age < 0.08 ? 4 : 2;
      ctx.fillRect(dot.x - size / 2, dot.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    for (const effect of game.effects)
      this.frame(
        effect.kind,
        effect.x,
        effect.y,
        48,
        48,
        Math.min(5, Math.floor(effect.age / 0.06)),
        effect.compact ? 0.5 : 1,
      );
    this.sprite("Paddle", game.paddle.x, game.paddle.y);
    const b = game.ball;
    this.frame(
      b.lava ? "LavaBallFlicker" : "BallGlint",
      b.x,
      b.y,
      20,
      20,
      Math.floor(b.age / (b.lava ? 0.1 : 0.12)) % (b.lava ? 4 : 6),
    );
    ctx.restore();
    for (const [label, y, value] of [
      ["Level", 100, game.level],
      ["Score", 300, game.score],
      ["High Score", 400, game.best],
    ]) {
      this.text(label, 660, y, true);
      this.text(String(value), 660, y + 50, false, "#ffffff");
    }
    this.text("Lives", 660, 200, true);
    for (let i = 0; i < game.lives; i++)
      this.sprite("heart", 660 + (i - (game.lives - 1) / 2) * 44, 250);
    if (b.lava)
      this.text(
        `Lava ${Math.ceil(b.lavaSeconds)}s`,
        660,
        520,
        false,
        "#ffb34f",
      );
    if (game.state === "playing") return;
    if (game.state === "ready" && game.introTime < game.introDuration) {
      const stage = game.levels[game.level - 1];
      const progress = Math.min(1, game.introTime / game.introDuration);
      const barHalf = Math.round((progress * 110) / 2) * 2;
      this.text(`LEVEL ${game.level}`, 260, 386, true);
      if (barHalf > 0) {
        ctx.fillStyle = "#8ee3ef";
        ctx.fillRect(260 - barHalf, 414, barHalf * 2, 2);
        ctx.fillStyle = "#edf7f7";
        ctx.fillRect(260 - barHalf, 414, 4, 2);
        ctx.fillRect(260 + barHalf - 4, 414, 4, 2);
      }
      if (stage?.name) this.text(stage.name.toUpperCase(), 260, 442);
      return;
    }
    ctx.drawImage(this.images.overlay, 0, 0);
    if (game.state === "ready") {
      this.text("READY?", 260, 220, true);
      this.text("MOUSE / ARROWS TO MOVE", 260, 325);
      this.text("CLICK / SPACE TO LAUNCH", 260, 370);
      return;
    }
    this.text(
      game.state === "pause"
        ? "Paused"
        : game.state === "win"
          ? "You Win!"
          : "Game Over!",
      260,
      205,
      true,
    );
    if (game.state === "win") this.text("The valley is free!", 260, 245);
    this.button(
      game.state === "pause" ? "resume" : "play again",
      260,
      300,
      game.state === "pause" ? "resume" : "start",
    );
    this.button("menu", 260, 400, "menu");
  }
}
