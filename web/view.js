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

export function tileIntroPose(
  level,
  row,
  col,
  isLava,
  introTime,
  introDuration,
) {
  if (!introDuration || introTime >= introDuration)
    return { visible: true, dx: 0, dy: 0, scale: 1, alpha: 1 };
  let order = 0,
    startDx = 0,
    startDy = -40;
  if (level === 1 || level === 7) {
    order = Math.hypot((col - 6) / 6, (row - 5.5) / 5.5) / Math.SQRT2;
    startDx = (col - 6) * 7;
    startDy = (row - 5.5) * 6 - 18;
  } else if (level === 2 || level === 10) {
    order = (row + Math.abs(col - 6) * 0.45) / (11 + 6 * 0.45);
    startDx = 0;
    startDy = -44;
  } else if (level === 3 || level === 9) {
    order =
      ((6 - Math.abs(col - 6)) * 0.65 + row * 0.35) / (6 * 0.65 + 11 * 0.35);
    startDx = col < 6 ? -52 : col > 6 ? 52 : 0;
    startDy = col === 6 ? -36 : -12;
  } else if (level === 4) {
    const ring = Math.min(row, 11 - row, col, 12 - col);
    const angle = (Math.atan2(row - 5.5, col - 6) + Math.PI) / (2 * Math.PI);
    order = (ring + angle * 0.65) / 5.65;
    startDx = (col - 6) * 7;
    startDy = (row - 5.5) * 5;
  } else if (level === 5) {
    order = (row + col) / 23;
    startDx = -30;
    startDy = -30;
  } else if (level === 6) {
    order = (11 - row + Math.abs(col - 6) * 0.3) / (11 + 6 * 0.3);
    startDx = 0;
    startDy = 40;
  } else {
    order =
      (col % 2) * 0.25 + (row / 11) * 0.55 + (Math.abs(col - 6) / 6) * 0.2;
    startDx = 0;
    startDy = col % 2 === 0 ? -44 : 36;
  }
  order = Math.max(0, Math.min(1, order));
  if (isLava) order = Math.min(1, order * 0.85 + 0.15);
  const tileDuration = 0.28;
  const delay = order * Math.max(0, introDuration - tileDuration);
  const raw = (introTime - delay) / tileDuration;
  if (raw <= 0) return { visible: false, dx: 0, dy: 0, scale: 0, alpha: 0 };
  const t = Math.min(1, raw);
  const ease = 1 - Math.pow(1 - t, 3);
  const back = 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  return {
    visible: true,
    dx: Math.round(startDx * (1 - ease)),
    dy: Math.round(startDy * (1 - ease)),
    scale: 0.35 + 0.65 * back,
    alpha: Math.min(1, t * 1.8),
  };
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
      const pose = tileIntroPose(
        game.level,
        brick.row ?? Math.round((brick.y - 60) / 20),
        brick.col ?? Math.round(brick.x / 40),
        false,
        game.introTime,
        game.introDuration,
      );
      if (!pose.visible) continue;
      const image = this.images[brick.type === "R" ? "Rock" : "Brick"];
      if (pose.scale === 1 && pose.alpha === 1 && !pose.dx && !pose.dy) {
        ctx.drawImage(image, brick.x, brick.y);
      } else {
        const w = Math.max(1, Math.round(image.width * pose.scale));
        const h = Math.max(1, Math.round(image.height * pose.scale));
        ctx.globalAlpha = pose.alpha;
        ctx.drawImage(
          image,
          Math.round(brick.x + image.width / 2 + pose.dx - w / 2),
          Math.round(brick.y + image.height / 2 + pose.dy - h / 2),
          w,
          h,
        );
        ctx.globalAlpha = 1;
      }
    }
    for (const pickup of game.pickups) {
      if (pickup.collected) continue;
      const pose = tileIntroPose(
        game.level,
        pickup.row ?? Math.round((pickup.y - 60) / 20),
        pickup.col ?? Math.round(pickup.x / 40),
        true,
        game.introTime,
        game.introDuration,
      );
      if (!pose.visible) continue;
      ctx.globalAlpha = pose.alpha;
      this.frame(
        "LavaPickupPulse",
        pickup.x + 19 + pose.dx,
        pickup.y + 9 + pose.dy,
        38,
        18,
        Math.floor(game.ball.age / 0.14) % 4,
        pose.scale,
      );
      ctx.globalAlpha = 1;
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
      const fade = Math.min(1, game.introTime / 0.18);
      ctx.globalAlpha = fade;
      this.text(`LEVEL ${game.level}`, 260, 390, true);
      if (stage?.name) this.text(stage.name.toUpperCase(), 260, 440);
      ctx.globalAlpha = 1;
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
