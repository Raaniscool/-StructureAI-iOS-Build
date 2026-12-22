import { ANIMAL_TYPES, TILE, TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT } from "./data.js";
import { formatClock, getTile } from "./world.js";

const hash = (x, y, salt = 0) => {
  let n = Math.imul(x + 17 + salt * 97, 374761393) + Math.imul(y + 31, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawTile(ctx, terrain, wx, wy, sx, sy) {
  const noise = hash(wx, wy);
  if (terrain === TILE.grass || terrain === TILE.darkGrass) {
    rect(ctx, sx, sy, TILE_SIZE, TILE_SIZE, terrain === TILE.grass ? (noise > 0.52 ? "#659c59" : "#619655") : "#4d814c");
    if (noise > 0.2) rect(ctx, sx + 4 + noise * 7, sy + 5, 2, 2, "#83b86a");
    if (noise > 0.6) rect(ctx, sx + 15, sy + 15 + noise * 3, 2, 3, "#4d824e");
    if (hash(wx, wy, 3) > 0.83) {
      rect(ctx, sx + 19, sy + 5, 2, 2, "#d8cc79");
      rect(ctx, sx + 18, sy + 6, 4, 1, "#d8cc79");
    }
  } else if (terrain === TILE.dirt) {
    rect(ctx, sx, sy, TILE_SIZE, TILE_SIZE, "#987650");
    rect(ctx, sx + 4, sy + 6, 4, 2, "#b08b5d");
    rect(ctx, sx + 15, sy + 17, 5, 2, "#7c5e43");
    rect(ctx, sx + 19, sy + 5, 2, 2, "#c09b68");
  } else if (terrain === TILE.sand) {
    rect(ctx, sx, sy, TILE_SIZE, TILE_SIZE, "#c9b579");
    rect(ctx, sx + 5, sy + 7, 2, 2, "#e1d19a");
    rect(ctx, sx + 16, sy + 15, 3, 2, "#b49c68");
  } else if (terrain === TILE.water || terrain === TILE.shallow) {
    rect(ctx, sx, sy, TILE_SIZE, TILE_SIZE, terrain === TILE.water ? "#397e91" : "#82b5a4");
    const wave = hash(wx, wy, 9);
    rect(ctx, sx + (wave > 0.5 ? 5 : 14), sy + (wave > 0.5 ? 8 : 17), 6, 1, terrain === TILE.water ? "#69a9ad" : "#b2d0b1");
    rect(ctx, sx + (wave > 0.5 ? 17 : 4), sy + (wave > 0.5 ? 20 : 4), 3, 1, terrain === TILE.water ? "#2d687f" : "#679c91");
  } else {
    rect(ctx, sx, sy, TILE_SIZE, TILE_SIZE, "#777f78");
    rect(ctx, sx + 3, sy + 5, 7, 5, "#929b8f");
    rect(ctx, sx + 15, sy + 14, 6, 4, "#5e6964");
    rect(ctx, sx + 11, sy + 3, 3, 2, "#b1b3a0");
  }
  rect(ctx, sx, sy, TILE_SIZE, 1, "#ffffff0c");
  rect(ctx, sx, sy + TILE_SIZE - 1, TILE_SIZE, 1, "#182b2020");
}

function drawPine(ctx, x, y, variant = 0) {
  rect(ctx, x + 9, y + 17, 7, 11, "#765038");
  rect(ctx, x + 11, y + 20, 3, 6, "#9a6740");
  const green = variant ? "#397247" : "#2f6e43";
  const light = variant ? "#5b9853" : "#4b8a4e";
  rect(ctx, x + 8, y + 4, 10, 6, green);
  rect(ctx, x + 5, y + 9, 16, 7, green);
  rect(ctx, x + 2, y + 14, 22, 8, green);
  rect(ctx, x + 7, y + 7, 7, 3, light);
  rect(ctx, x + 5, y + 13, 8, 3, light);
  rect(ctx, x + 17, y + 16, 5, 4, "#285c3a");
  rect(ctx, x + 9, y + 21, 5, 2, "#245a39");
  rect(ctx, x + 5, y + 21, 17, 2, "#244f36");
}

function drawBirch(ctx, x, y) {
  rect(ctx, x + 11, y + 13, 5, 16, "#e1d8ba");
  rect(ctx, x + 12, y + 16, 3, 2, "#696b56");
  rect(ctx, x + 11, y + 22, 5, 2, "#77725c");
  rect(ctx, x + 3, y + 5, 18, 12, "#4f9454");
  rect(ctx, x + 7, y + 1, 11, 10, "#6aa95b");
  rect(ctx, x + 1, y + 10, 7, 8, "#367848");
  rect(ctx, x + 16, y + 9, 9, 8, "#397b49");
  rect(ctx, x + 7, y + 6, 5, 3, "#8cbd68");
  rect(ctx, x + 14, y + 4, 4, 3, "#8cbd68");
}

function drawRock(ctx, x, y, ore = null) {
  rect(ctx, x + 4, y + 13, 17, 12, "#4c5c5c");
  rect(ctx, x + 7, y + 8, 12, 8, "#778783");
  rect(ctx, x + 10, y + 5, 7, 6, "#a2aaa0");
  rect(ctx, x + 5, y + 19, 15, 4, "#3d4a4a");
  rect(ctx, x + 10, y + 9, 5, 2, "#c1c4b3");
  if (ore === "copper") {
    rect(ctx, x + 8, y + 14, 3, 3, "#c77943");
    rect(ctx, x + 16, y + 18, 3, 3, "#d68b4a");
  } else if (ore === "iron") {
    rect(ctx, x + 7, y + 16, 3, 3, "#3d4247");
    rect(ctx, x + 15, y + 12, 4, 3, "#43484b");
  }
}

function drawObject(ctx, object, sx, sy, selected) {
  if (selected) {
    rect(ctx, sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4, "#f6d66b22");
    ctx.strokeStyle = "#f5d36c";
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
  }
  if (object.type === "tree") drawPine(ctx, sx, sy, 0);
  else if (object.type === "birch") drawBirch(ctx, sx, sy);
  else if (object.type === "berry") {
    rect(ctx, sx + 5, sy + 13, 15, 9, "#3c7546");
    rect(ctx, sx + 8, sy + 9, 10, 8, "#57924d");
    rect(ctx, sx + 7, sy + 12, 3, 3, "#6eaa58");
    if (object.regrow <= 0) {
      rect(ctx, sx + 8, sy + 10, 3, 3, "#d65d70");
      rect(ctx, sx + 16, sy + 13, 3, 3, "#e06c79");
      rect(ctx, sx + 13, sy + 7, 3, 3, "#c34c68");
    }
  } else if (object.type === "pebble") {
    rect(ctx, sx + 6, sy + 17, 6, 5, "#a1aaa0");
    rect(ctx, sx + 13, sy + 13, 7, 7, "#76857c");
    rect(ctx, sx + 15, sy + 14, 3, 2, "#d0d0b9");
  } else if (["boulder", "copper", "iron"].includes(object.type)) drawRock(ctx, sx, sy, object.type === "boulder" ? null : object.type);
  else if (object.type === "stump") {
    rect(ctx, sx + 6, sy + 16, 13, 8, "#815535");
    rect(ctx, sx + 7, sy + 14, 12, 3, "#ba8a56");
    rect(ctx, sx + 10, sy + 18, 5, 4, "#5e3e2c");
  } else if (object.type === "reed") {
    rect(ctx, sx + 11, sy + 12, 2, 13, "#b0a64f");
    rect(ctx, sx + 7, sy + 8, 2, 14, "#699455");
    rect(ctx, sx + 16, sy + 6, 2, 16, "#7ca35c");
    rect(ctx, sx + 14, sy + 6, 5, 3, "#9d7548");
  }
  if (object.hp < object.maxHp && object.maxHp > 1) {
    rect(ctx, sx + 5, sy + 2, 15, 3, "#24352c");
    rect(ctx, sx + 6, sy + 3, 13 * object.hp / object.maxHp, 1, "#f0ca65");
  }
}

function drawAnimal(ctx, animal, sx, sy, seconds) {
  const bob = Math.sin(seconds * 6 + animal.id) > 0 ? 0 : 1;
  const x = sx, y = sy + bob;
  if (animal.type === "rabbit") {
    rect(ctx, x + 7, y + 15, 13, 8, "#c6bba0");
    rect(ctx, x + 15, y + 11, 8, 8, "#dfd4b9");
    rect(ctx, x + 16, y + 4, 3, 9, "#d4c6a8");
    rect(ctx, x + 20, y + 3, 3, 10, "#d4c6a8");
    rect(ctx, x + 18, y + 6, 1, 5, "#c98e88");
    rect(ctx, x + 21, y + 5, 1, 5, "#c98e88");
    rect(ctx, x + 21, y + 14, 2, 2, "#2c342d");
    rect(ctx, x + 4, y + 17, 5, 5, "#eee5d3");
  } else if (animal.type === "deer") {
    rect(ctx, x + 6, y + 15, 15, 9, "#aa774d");
    rect(ctx, x + 16, y + 10, 7, 9, "#c28c59");
    rect(ctx, x + 18, y + 5, 2, 7, "#7d563c");
    rect(ctx, x + 21, y + 6, 2, 6, "#7d563c");
    rect(ctx, x + 17, y + 3, 1, 5, "#e0d4b4");
    rect(ctx, x + 22, y + 4, 1, 5, "#e0d4b4");
    rect(ctx, x + 8, y + 22, 2, 5, "#6e4936");
    rect(ctx, x + 17, y + 22, 2, 5, "#6e4936");
    rect(ctx, x + 22, y + 14, 2, 2, "#2b302a");
  } else {
    rect(ctx, x + 5, y + 14, 17, 11, "#665045");
    rect(ctx, x + 17, y + 12, 8, 8, "#84634f");
    rect(ctx, x + 21, y + 17, 5, 3, "#3b302a");
    rect(ctx, x + 9, y + 22, 3, 5, "#493c35");
    rect(ctx, x + 18, y + 22, 3, 5, "#493c35");
    rect(ctx, x + 19, y + 10, 3, 3, "#4d3b33");
  }
  if (animal.hp < animal.maxHp) {
    rect(ctx, sx + 4, sy + 2, 20, 3, "#24352c");
    rect(ctx, sx + 5, sy + 3, 18 * animal.hp / animal.maxHp, 1, "#d96760");
  }
}

function drawPlayer(ctx, player, seconds) {
  const bob = Math.sin(seconds * 9) * 0.8;
  const x = -11, y = -15 + bob;
  rect(ctx, x + 6, y + 17, 7, 9, "#355d85");
  rect(ctx, x + 13, y + 17, 7, 9, "#294b70");
  rect(ctx, x + 5, y + 24, 7, 4, "#423b36");
  rect(ctx, x + 14, y + 24, 7, 4, "#423b36");
  rect(ctx, x + 5, y + 8, 16, 12, "#4f9b83");
  rect(ctx, x + 8, y + 9, 9, 8, "#75ba92");
  rect(ctx, x + 8, y + 1, 11, 10, "#d8ad82");
  rect(ctx, x + 7, y - 1, 13, 5, "#523d31");
  rect(ctx, x + 7, y + 5, 3, 4, "#523d31");
  rect(ctx, x + 16, y + 6, 2, 2, "#2b302c");
  rect(ctx, x + 3, y + 12, 4, 8, "#d4a27b");
  rect(ctx, x + 20, y + 12, 4, 8, "#d4a27b");
}

function drawPlaced(ctx, item, sx, sy, seconds) {
  if (item.type === "campfire") {
    rect(ctx, sx + 4, sy + 18, 17, 5, "#69523d");
    rect(ctx, sx + 7, sy + 15, 12, 4, "#8c6742");
    rect(ctx, sx + 10, sy + 8, 5, 10, "#e89b45");
    rect(ctx, sx + 11, sy + 5 + Math.floor(Math.sin(seconds * 8) * 2), 3, 9, "#f3d66c");
    rect(ctx, sx + 6, sy + 15, 12, 2, "#d1b077");
  } else {
    rect(ctx, sx + 3, sy + 13, 19, 11, "#815a3d");
    rect(ctx, sx + 2, sy + 10, 21, 5, "#b98a59");
    rect(ctx, sx + 5, sy + 7, 5, 5, "#cfaa75");
    rect(ctx, sx + 14, sy + 6, 5, 6, "#93714e");
    rect(ctx, sx + 5, sy + 18, 15, 2, "#5b402f");
  }
}

function drawDrop(ctx, drop, sx, sy, seconds) {
  const blink = Math.floor(seconds * 3 + drop.id) % 2 === 0;
  rect(ctx, sx + 9, sy + 13, 7, 6, drop.item === "raw_meat" ? "#b94f51" : "#d5c7a3");
  rect(ctx, sx + 11, sy + 11, 3, 2, drop.item === "raw_meat" ? "#e78678" : "#eee2bf");
  if (blink) rect(ctx, sx + 8, sy + 9, 2, 2, "#fff4b4");
}

export function drawWorld(ctx, canvas, world, selectedObjectId = null) {
  const width = canvas.width, height = canvas.height;
  const player = world.player;
  const cameraX = player.x * TILE_SIZE - width / 2;
  const cameraY = player.y * TILE_SIZE - height / 2;
  const startX = Math.max(0, Math.floor(cameraX / TILE_SIZE) - 1);
  const startY = Math.max(0, Math.floor(cameraY / TILE_SIZE) - 1);
  const endX = Math.min(WORLD_WIDTH, Math.ceil((cameraX + width) / TILE_SIZE) + 1);
  const endY = Math.min(WORLD_HEIGHT, Math.ceil((cameraY + height) / TILE_SIZE) + 1);
  const px = width / 2, py = height / 2;
  const seconds = world.time.elapsed;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#243e35";
  ctx.fillRect(0, 0, width, height);

  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const sx = Math.floor(x * TILE_SIZE - cameraX);
      const sy = Math.floor(y * TILE_SIZE - cameraY);
      drawTile(ctx, getTile(world, x, y), x, y, sx, sy);
    }
  }

  for (const item of world.placed) {
    if (item.x < startX - 1 || item.y < startY - 1 || item.x > endX + 1 || item.y > endY + 1) continue;
    drawPlaced(ctx, item, Math.floor(item.x * TILE_SIZE - cameraX - TILE_SIZE / 2), Math.floor(item.y * TILE_SIZE - cameraY - TILE_SIZE / 2), seconds);
  }
  for (const object of world.objects) {
    if (object.x < startX - 1 || object.y < startY - 1 || object.x > endX + 1 || object.y > endY + 1) continue;
    drawObject(ctx, object, Math.floor(object.x * TILE_SIZE - cameraX - TILE_SIZE / 2), Math.floor(object.y * TILE_SIZE - cameraY - TILE_SIZE / 2), object.id === selectedObjectId);
  }
  for (const animal of world.animals) {
    if (animal.x < startX - 1 || animal.y < startY - 1 || animal.x > endX + 1 || animal.y > endY + 1) continue;
    drawAnimal(ctx, animal, Math.floor(animal.x * TILE_SIZE - cameraX - TILE_SIZE / 2), Math.floor(animal.y * TILE_SIZE - cameraY - TILE_SIZE / 2), seconds);
  }
  for (const drop of world.drops) {
    if (drop.x < startX - 1 || drop.y < startY - 1 || drop.x > endX + 1 || drop.y > endY + 1) continue;
    drawDrop(ctx, drop, Math.floor(drop.x * TILE_SIZE - cameraX - TILE_SIZE / 2), Math.floor(drop.y * TILE_SIZE - cameraY - TILE_SIZE / 2), seconds);
  }

  // Character shadow and sprite are drawn last so the player stays readable.
  rect(ctx, px - 9, py + 9, 19, 5, "#15271f55");
  drawPlayer(ctx, player, seconds);

  // Interaction radius hint.
  ctx.strokeStyle = "#fff0a54a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(px, py, TILE_SIZE * 2, 0, Math.PI * 2);
  ctx.stroke();

  const clock = formatClock(world.time.minutes);
  if (clock.night) {
    const darkness = clock.text.startsWith("19") || clock.text.startsWith("20") ? 0.22 : 0.38;
    ctx.fillStyle = `rgba(16, 26, 49, ${darkness})`;
    ctx.fillRect(0, 0, width, height);
    const gradient = ctx.createRadialGradient(px, py, 70, px, py, 400);
    gradient.addColorStop(0, "rgba(255,218,131,.11)");
    gradient.addColorStop(1, "rgba(255,218,131,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle edge vignette makes the viewport feel like a game screen.
  const vignette = ctx.createRadialGradient(px, py, 160, px, py, Math.max(width, height) * 0.75);
  vignette.addColorStop(0, "rgba(5,18,13,0)");
  vignette.addColorStop(1, "rgba(5,18,13,.25)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

export function canvasToWorld(canvas, world, clientX, clientY) {
  const bounds = canvas.getBoundingClientRect();
  // The canvas uses object-fit: contain. Account for the letterboxed area so
  // taps map to the same world tile on both portrait and landscape screens.
  const scale = Math.min(bounds.width / canvas.width, bounds.height / canvas.height);
  const renderedWidth = canvas.width * scale;
  const renderedHeight = canvas.height * scale;
  const offsetX = (bounds.width - renderedWidth) / 2;
  const offsetY = (bounds.height - renderedHeight) / 2;
  const localX = (clientX - bounds.left - offsetX) / scale;
  const localY = (clientY - bounds.top - offsetY) / scale;
  return {
    x: Math.floor((localX + world.player.x * TILE_SIZE - canvas.width / 2) / TILE_SIZE),
    y: Math.floor((localY + world.player.y * TILE_SIZE - canvas.height / 2) / TILE_SIZE)
  };
}
