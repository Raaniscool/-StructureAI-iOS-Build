import {
  ANIMAL_TYPES, HOTBAR, ITEMS, OBJECTS, RECIPES,
  TILE, TILE_NAMES, WORLD_HEIGHT, WORLD_WIDTH, clamp
} from "./data.js";

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const randomInt = (random, min, max) => Math.floor(random() * (max - min + 1)) + min;
const tileIndex = (x, y) => y * WORLD_WIDTH + x;
const inBounds = (x, y) => x >= 0 && y >= 0 && x < WORLD_WIDTH && y < WORLD_HEIGHT;

function terrainAt(x, y, random) {
  const pondX = 57, pondY = 34;
  const pondDistance = Math.hypot((x - pondX) * 0.85, (y - pondY) * 1.1);
  if (pondDistance < 7.2) return TILE.water;
  if (pondDistance < 9) return TILE.shallow;

  const ridge = Math.sin(x * 0.17) * 2.5 + Math.cos(y * 0.13) * 2.5;
  if ((x < 25 && y < 36 && random() > 0.18) || (x > 65 && y > 55 && random() > 0.22)) return TILE.stone;
  if (x > 66 && y < 24 && random() > 0.25) return TILE.sand;
  if (pondDistance < 11) return TILE.sand;
  if (random() < 0.08 + Math.max(0, ridge) * 0.012) return TILE.darkGrass;
  return random() < 0.075 ? TILE.dirt : TILE.grass;
}

export function createWorld(seed = 872341) {
  const random = seededRandom(seed);
  const tiles = new Uint8Array(WORLD_WIDTH * WORLD_HEIGHT);
  const objects = [];
  const animals = [];
  let objectId = 0;
  let animalId = 0;
  const spawn = { x: 45.5, y: 45.5 };

  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let x = 0; x < WORLD_WIDTH; x++) {
      let terrain = terrainAt(x, y, random);
      const nearStart = Math.hypot(x - spawn.x, y - spawn.y) < 7;
      if (nearStart && terrain !== TILE.water) terrain = TILE.grass;
      tiles[tileIndex(x, y)] = terrain;
      if (nearStart || terrain === TILE.water || terrain === TILE.shallow) continue;

      const roll = random();
      if (terrain === TILE.stone) {
        if (roll < 0.065) objects.push({ id: ++objectId, type: "boulder", x: x + 0.5, y: y + 0.5, hp: OBJECTS.boulder.health, maxHp: OBJECTS.boulder.health });
        else if (roll < 0.09) objects.push({ id: ++objectId, type: x > 60 ? "iron" : "copper", x: x + 0.5, y: y + 0.5, hp: 6, maxHp: 6 });
        continue;
      }

      if (roll < 0.095) {
        objects.push({ id: ++objectId, type: random() < 0.22 ? "birch" : "tree", x: x + 0.5, y: y + 0.5, hp: 4, maxHp: 4 });
      } else if (roll < 0.116) {
        objects.push({ id: ++objectId, type: "berry", x: x + 0.5, y: y + 0.5, hp: 1, maxHp: 1, regrow: 0 });
      } else if (roll < 0.15) {
        objects.push({ id: ++objectId, type: "pebble", x: x + 0.5, y: y + 0.5, hp: 1, maxHp: 1 });
      } else if (terrain === TILE.shallow && roll < 0.3) {
        objects.push({ id: ++objectId, type: "reed", x: x + 0.5, y: y + 0.5, hp: 1, maxHp: 1 });
      }
    }
  }

  // A tiny starter cache gives the player a useful first minute without
  // removing the need to explore for the rest of the materials.
  objects.push(
    { id: ++objectId, type: "pebble", x: 44.5, y: 45.5, hp: 1, maxHp: 1 },
    { id: ++objectId, type: "pebble", x: 46.5, y: 46.5, hp: 1, maxHp: 1 },
    { id: ++objectId, type: "berry", x: 48.5, y: 45.5, hp: 1, maxHp: 1, regrow: 0 },
    { id: ++objectId, type: "tree", x: 43.5, y: 49.5, hp: OBJECTS.tree.health, maxHp: OBJECTS.tree.health }
  );

  // Spawn wildlife around clearings, with enough distance that the first few seconds are calm.
  for (let i = 0; i < 34; i++) {
    const x = randomInt(random, 8, WORLD_WIDTH - 9) + 0.5;
    const y = randomInt(random, 8, WORLD_HEIGHT - 9) + 0.5;
    const terrain = tiles[tileIndex(Math.floor(x), Math.floor(y))];
    if (terrain === TILE.water || terrain === TILE.shallow || terrain === TILE.stone) continue;
    if (Math.hypot(x - spawn.x, y - spawn.y) < 9) continue;
    const type = random() < 0.55 ? "rabbit" : random() < 0.74 ? "deer" : "boar";
    animals.push({
      id: ++animalId, type, x, y,
      hp: ANIMAL_TYPES[type].health,
      maxHp: ANIMAL_TYPES[type].health,
      vx: 0, vy: 0, think: random() * 2,
      hurtCooldown: 0, flee: 0, aggro: 0
    });
  }

  return {
    version: 2,
    seed,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    tiles: Array.from(tiles),
    objects,
    animals,
    drops: [],
    placed: [],
    nextId: Math.max(objectId, animalId) + 1,
    player: { x: spawn.x, y: spawn.y, dir: "down", health: 100, hunger: 84, hitCooldown: 0, attackCooldown: 0 },
    inventory: { wood: 4, stone: 3, fiber: 2, berries: 3 },
    time: { minutes: 8 * 60, elapsed: 0 },
    cooking: [],
    selectedSlot: 0,
    message: "The valley is quiet. Find loose stones and wood to make your first tools."
  };
}

export function getTile(world, x, y) {
  if (!inBounds(x, y)) return TILE.water;
  return world.tiles[tileIndex(x, y)];
}

export function getInventoryCount(world, itemId) {
  return world.inventory[itemId] || 0;
}

export function addItem(world, itemId, amount = 1) {
  if (!ITEMS[itemId] || !Number.isFinite(amount) || amount <= 0) return;
  world.inventory[itemId] = (world.inventory[itemId] || 0) + Math.floor(amount);
}

export function removeItem(world, itemId, amount = 1) {
  if (getInventoryCount(world, itemId) < amount || amount <= 0) return false;
  world.inventory[itemId] -= amount;
  if (world.inventory[itemId] <= 0) delete world.inventory[itemId];
  return true;
}

export function getNearestObject(world, range = 1.8) {
  let nearest = null;
  let bestDistance = range;
  for (const object of world.objects) {
    const d = distance(world.player, object);
    if (d < bestDistance) { nearest = object; bestDistance = d; }
  }
  return nearest;
}

export function getNearestAnimal(world, range = 2.2) {
  let nearest = null;
  let bestDistance = range;
  for (const animal of world.animals) {
    const d = distance(world.player, animal);
    if (d < bestDistance) { nearest = animal; bestDistance = d; }
  }
  return nearest;
}

export function getNearbyStation(world, type, range = 2.5) {
  let nearest = null;
  let bestDistance = range;
  for (const item of world.placed) {
    if (item.type !== type) continue;
    const d = distance(world.player, item);
    if (d < bestDistance) { nearest = item; bestDistance = d; }
  }
  return nearest;
}

export function isBlocked(world, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  const terrain = getTile(world, tx, ty);
  if (terrain === TILE.water || terrain === TILE.stone) return true;
  for (const object of world.objects) {
    if (!OBJECTS[object.type]?.solid) continue;
    if (Math.hypot(object.x - x, object.y - y) < 0.58) return true;
  }
  for (const item of world.placed) {
    if (Math.hypot(item.x - x, item.y - y) < 0.42) return true;
  }
  return false;
}

export function harvestObject(world, objectId) {
  const object = world.objects.find(item => item.id === objectId);
  if (!object) return { ok: false, message: "That resource is gone." };
  if (distance(world.player, object) > 2.0) return { ok: false, message: "Move closer to gather that." };

  if (object.type === "berry") {
    if (object.regrow > world.time.elapsed) return { ok: false, message: "This bush needs time to grow more berries." };
    const amount = 2 + Math.floor(Math.random() * 3);
    addItem(world, "berries", amount);
    object.regrow = world.time.elapsed + 85;
    return { ok: true, message: `Gathered ${amount} wild berries.` };
  }
  if (object.type === "pebble") {
    const amount = 1 + Math.floor(Math.random() * 2);
    addItem(world, "stone", amount);
    world.objects = world.objects.filter(item => item.id !== objectId);
    return { ok: true, message: `Picked up ${amount} loose stone.` };
  }
  if (object.type === "reed") {
    addItem(world, "fiber", 2);
    world.objects = world.objects.filter(item => item.id !== objectId);
    return { ok: true, message: "Gathered plant fiber." };
  }
  if (object.type === "tree" || object.type === "birch") {
    const axePower = getInventoryCount(world, "iron_axe") > 0 ? 3 : getInventoryCount(world, "stone_axe") > 0 ? 2 : 1;
    object.hp -= axePower;
    if (object.hp <= 0) {
      const amount = 5 + Math.floor(Math.random() * 3);
      addItem(world, "wood", amount);
      object.type = "stump";
      object.hp = 1;
      object.maxHp = 1;
      object.regrow = world.time.elapsed + 180;
      return { ok: true, message: `Tree felled. Collected ${amount} wood.` };
    }
    return { ok: true, message: `Chopping... ${Math.max(0, object.hp)} strength left.` };
  }
  if (["boulder", "copper", "iron"].includes(object.type)) {
    const hasPickaxe = getInventoryCount(world, "stone_pickaxe") > 0 || getInventoryCount(world, "iron_pickaxe") > 0;
    if (!hasPickaxe) return { ok: false, message: "You need a pickaxe to mine this deposit. Collect loose stones first." };
    const power = getInventoryCount(world, "iron_pickaxe") > 0 ? 3 : 1;
    object.hp -= power;
    if (object.hp <= 0) {
      if (object.type === "boulder") {
        const amount = 4 + Math.floor(Math.random() * 3);
        addItem(world, "stone", amount);
        world.objects = world.objects.filter(item => item.id !== objectId);
        return { ok: true, message: `Mined ${amount} stone.` };
      }
      const item = object.type === "copper" ? "copper" : "iron";
      const amount = 2 + Math.floor(Math.random() * 3);
      addItem(world, item, amount);
      world.objects = world.objects.filter(entry => entry.id !== objectId);
      return { ok: true, message: `Mined ${amount} ${item} ore.` };
    }
    return { ok: true, message: `Mining... ${Math.max(0, object.hp)} strength left.` };
  }
  return { ok: false, message: "You cannot gather that." };
}

export function attackAnimal(world, animalId) {
  const animal = world.animals.find(item => item.id === animalId);
  if (!animal) return { ok: false, message: "The animal moved away." };
  if (distance(world.player, animal) > 2.35) return { ok: false, message: "Get a little closer to reach it." };
  if (world.player.attackCooldown > 0) return { ok: false, message: "Wait for your next swing." };

  const damage = getInventoryCount(world, "spear") > 0 ? 28 : 10;
  animal.hp -= damage;
  animal.flee = 2.2;
  animal.aggro = animal.type === "boar" ? 5 : 0;
  world.player.attackCooldown = 0.48;
  if (animal.hp <= 0) {
    const type = ANIMAL_TYPES[animal.type];
    const meat = type.meat[0] + Math.floor(Math.random() * (type.meat[1] - type.meat[0] + 1));
    const hide = type.hide[0] + Math.floor(Math.random() * (type.hide[1] - type.hide[0] + 1));
    world.drops.push({ id: world.nextId++, x: animal.x, y: animal.y, item: "raw_meat", count: meat, ttl: 180 });
    if (hide > 0) world.drops.push({ id: world.nextId++, x: animal.x + 0.35, y: animal.y, item: "hide", count: hide, ttl: 180 });
    world.animals = world.animals.filter(entry => entry.id !== animalId);
    return { ok: true, message: `Hunted a ${type.name.toLowerCase()}. Raw meat dropped nearby.` };
  }
  return { ok: true, message: `Hit the ${ANIMAL_TYPES[animal.type].name}. It is trying to get away.` };
}

export function pickupDrops(world) {
  let collected = 0;
  world.drops = world.drops.filter(drop => {
    if (distance(world.player, drop) < 1.25) {
      addItem(world, drop.item, drop.count);
      collected += drop.count;
      return false;
    }
    return true;
  });
  return collected;
}

export function craftItem(world, recipeId) {
  const recipe = RECIPES.find(item => item.id === recipeId);
  if (!recipe) return { ok: false, message: "Unknown recipe." };
  if (recipe.station === "workbench" && !getNearbyStation(world, "workbench")) {
    return { ok: false, message: "You need to stand beside a workbench for that recipe." };
  }
  for (const [item, amount] of Object.entries(recipe.ingredients)) {
    if (getInventoryCount(world, item) < amount) return { ok: false, message: `Not enough ${ITEMS[item].name.toLowerCase()}.` };
  }
  for (const [item, amount] of Object.entries(recipe.ingredients)) removeItem(world, item, amount);
  addItem(world, recipe.id, recipe.output);
  return { ok: true, message: `Crafted ${recipe.name}.` };
}

export function placeItem(world, itemId, x, y) {
  if (!["campfire", "workbench"].includes(itemId)) return { ok: false, message: "That item cannot be placed." };
  if (getInventoryCount(world, itemId) < 1) return { ok: false, message: `You do not have a ${ITEMS[itemId].name.toLowerCase()}.` };
  if (Math.hypot(world.player.x - (x + 0.5), world.player.y - (y + 0.5)) > 3.0) return { ok: false, message: "Place it closer to your character." };
  if (!inBounds(x, y)) return { ok: false, message: "You cannot build outside the map." };
  const terrain = getTile(world, x, y);
  if (terrain === TILE.water || terrain === TILE.shallow || terrain === TILE.stone) return { ok: false, message: "You need clear, level ground for that." };
  if (Math.hypot(world.player.x - (x + 0.5), world.player.y - (y + 0.5)) < 0.85) return { ok: false, message: "Move a little farther away before placing that." };
  if (world.objects.some(object => Math.floor(object.x) === x && Math.floor(object.y) === y)) return { ok: false, message: "Clear that spot first." };
  if (world.placed.some(item => Math.floor(item.x) === x && Math.floor(item.y) === y)) return { ok: false, message: "There is already something built there." };
  if (world.animals.some(animal => Math.floor(animal.x) === x && Math.floor(animal.y) === y)) return { ok: false, message: "An animal is standing there. Choose another spot." };
  removeItem(world, itemId, 1);
  world.placed.push({ id: world.nextId++, type: itemId, x: x + 0.5, y: y + 0.5 });
  return { ok: true, message: `${ITEMS[itemId].name.replace(" Kit", "")} placed.` };
}

export function cookMeat(world, amount = 1) {
  const fire = getNearbyStation(world, "campfire", 3.0);
  if (!fire) return { ok: false, message: "You need to be near a campfire to cook." };
  const available = getInventoryCount(world, "raw_meat");
  const queued = world.cooking.reduce((sum, job) => sum + job.amount, 0);
  if (available < 1) return { ok: false, message: "You do not have any raw meat to cook." };
  const count = Math.min(Math.max(1, amount), available, 3 - queued);
  if (count <= 0) return { ok: false, message: "The campfire is busy." };
  // Reserve ingredients immediately so eating or another action cannot spend meat
  // that is already on the fire.
  removeItem(world, "raw_meat", count);
  world.cooking.push({ amount: count, doneAt: world.time.elapsed + 5 + count * 2 });
  return { ok: true, message: `Cooking ${count} piece${count === 1 ? "" : "s"} of meat.` };
}

export function eatFood(world, itemId) {
  const item = ITEMS[itemId];
  if (item?.kind !== "food") return { ok: false, message: "That is not food." };
  if (getInventoryCount(world, itemId) < 1) return { ok: false, message: "You do not have any of that food." };
  removeItem(world, itemId, 1);
  world.player.hunger = clamp(world.player.hunger + item.hunger, 0, 100);
  if (item.health) world.player.health = clamp(world.player.health + item.health, 0, 100);
  return { ok: true, message: `Ate ${item.name.toLowerCase()}.` };
}

export function updateWorld(world, deltaSeconds) {
  const dt = Math.min(0.1, Math.max(0, deltaSeconds));
  const events = [];
  world.time.elapsed += dt;
  world.time.minutes += dt * 2;
  world.player.hunger = clamp(world.player.hunger - dt * 0.075, 0, 100);
  if (world.player.hunger <= 0) {
    world.player.health = clamp(world.player.health - dt * 0.55, 0, 100);
    if (!world.player.starveWarned) {
      events.push({ message: "You are starving. Eat something before your health runs out.", tone: "warning" });
      world.player.starveWarned = true;
    }
  } else {
    world.player.starveWarned = false;
  }
  world.player.attackCooldown = Math.max(0, world.player.attackCooldown - dt);
  world.player.hitCooldown = Math.max(0, world.player.hitCooldown - dt);

  for (const animal of world.animals) {
    const info = ANIMAL_TYPES[animal.type];
    animal.think -= dt;
    animal.flee = Math.max(0, animal.flee - dt);
    animal.aggro = Math.max(0, animal.aggro - dt);
    animal.hurtCooldown = Math.max(0, animal.hurtCooldown - dt);
    const d = distance(world.player, animal);
    if (animal.type === "boar" && animal.aggro > 0 && d < 2 && animal.hurtCooldown <= 0) {
      world.player.health = clamp(world.player.health - info.damage, 0, 100);
      animal.hurtCooldown = 1.3;
      events.push({ message: "The boar shoved you back!", tone: "warning" });
    }
    if (animal.think <= 0) {
      animal.think = 0.6 + Math.random() * 1.6;
      let dx = Math.random() - 0.5, dy = Math.random() - 0.5;
      if (animal.type === "boar" && animal.aggro > 0) {
        const length = Math.max(0.01, d);
        dx = (world.player.x - animal.x) / length;
        dy = (world.player.y - animal.y) / length;
      } else if (animal.flee > 0 || d < 4.5) {
        const length = Math.max(0.01, d);
        dx = (animal.x - world.player.x) / length;
        dy = (animal.y - world.player.y) / length;
      }
      const length = Math.hypot(dx, dy) || 1;
      animal.vx = dx / length;
      animal.vy = dy / length;
    }
    const speed = animal.type === "boar" && animal.aggro > 0
      ? info.speed * 1.2
      : info.speed * (animal.flee > 0 ? 1.45 : 0.5);
    animal.x += animal.vx * speed * dt;
    animal.y += animal.vy * speed * dt;
    animal.x = clamp(animal.x, 2, WORLD_WIDTH - 2);
    animal.y = clamp(animal.y, 2, WORLD_HEIGHT - 2);
  }

  world.drops = world.drops.filter(drop => {
    drop.ttl -= dt;
    return drop.ttl > 0;
  });

  for (const job of [...world.cooking]) {
    if (world.time.elapsed >= job.doneAt) {
      addItem(world, "cooked_meat", job.amount);
      world.cooking = world.cooking.filter(entry => entry !== job);
      events.push({ message: `Cooked ${job.amount} piece${job.amount === 1 ? "" : "s"} of meat. Collect it from your supplies.`, tone: "success" });
    }
  }

  for (const object of world.objects) {
    if (object.type === "berry" && object.regrow > 0 && world.time.elapsed >= object.regrow) object.regrow = 0;
    if (object.type === "stump" && world.time.elapsed >= object.regrow) {
      object.type = "tree"; object.hp = OBJECTS.tree.health; object.maxHp = OBJECTS.tree.health; object.regrow = 0;
    }
  }
  return events;
}

export function formatClock(minutes) {
  const total = Math.floor(minutes);
  const day = Math.floor(total / 1440) + 1;
  const minuteOfDay = total % 1440;
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  return { day, text: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`, night: hour < 6 || hour >= 19 };
}

export function getRecipeStatus(world, recipe) {
  const stationOk = recipe.station !== "workbench" || Boolean(getNearbyStation(world, "workbench"));
  const ingredientsOk = Object.entries(recipe.ingredients).every(([item, amount]) => getInventoryCount(world, item) >= amount);
  return { stationOk, ingredientsOk, canCraft: stationOk && ingredientsOk };
}

export function getHotbarItem(world, slot) {
  const itemId = HOTBAR[slot];
  return itemId ? { id: itemId, ...ITEMS[itemId], count: getInventoryCount(world, itemId) } : null;
}
