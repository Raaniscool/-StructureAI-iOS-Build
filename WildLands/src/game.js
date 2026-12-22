import { ANIMAL_TYPES, HOTBAR, ITEMS, OBJECTS, RECIPES, TILE, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH, clamp } from "./data.js";
import {
  attackAnimal, cookMeat, createWorld, craftItem, eatFood,
  formatClock, getHotbarItem, getInventoryCount, getNearbyStation,
  getNearestAnimal, getNearestObject, getRecipeStatus, getTile, harvestObject,
  isBlocked, pickupDrops, placeItem, updateWorld
} from "./world.js";
import { canvasToWorld, drawWorld } from "./art.js";

const SAVE_KEY = "wildlands-save-v1";
const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d", { alpha: false });
ctx.imageSmoothingEnabled = false;

let world = loadWorld();
let selectedObjectId = null;
let lastFrame = performance.now();
let renderAccumulator = 0;
let saveAccumulator = 0;
let keys = new Set();
let selectedSlot = 0;
let gamePaused = false;
let currentPanel = "inventory";
let statusText = "Explore the valley. Gather loose stones and wood to craft your first tools.";

function $(selector) { return document.querySelector(selector); }

function loadWorld() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createWorld();
    const saved = JSON.parse(raw);
    if (saved.version !== 2 || !Array.isArray(saved.tiles) || saved.tiles.length !== WORLD_WIDTH * WORLD_HEIGHT ||
        !saved.player || !Array.isArray(saved.objects) || !Array.isArray(saved.animals)) return createWorld();
    return saved;
  } catch {
    return createWorld();
  }
}

function saveGame(showToast = false) {
  try {
    world.selectedSlot = selectedSlot;
    localStorage.setItem(SAVE_KEY, JSON.stringify(world));
    $("#saveState").textContent = "SAVED";
    $("#saveState").classList.add("saved");
    if (showToast) toast("World saved on this browser.", "success");
    return true;
  } catch (error) {
    console.error("Save failed:", error);
    $("#saveState").textContent = "SAVE ERROR";
    toast("Could not save. Browser storage may be full or disabled.", "warning");
    return false;
  }
}

function toast(message, type = "normal") {
  const element = document.createElement("div");
  element.className = `toast ${type}`;
  element.textContent = message;
  $("#toastArea").append(element);
  window.setTimeout(() => element.remove(), 2800);
}

function updateStatus(message) {
  statusText = message;
  $("#statusMessage").textContent = message;
}

function inventoryEntries() {
  const order = ["wood", "stone", "fiber", "berries", "raw_meat", "cooked_meat", "hide", "copper", "iron"];
  return Object.entries(world.inventory)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
}

function renderVitals() {
  const player = world.player;
  $("#healthValue").textContent = Math.ceil(player.health);
  $("#hungerValue").textContent = Math.ceil(player.hunger);
  $("#healthFill").style.width = `${player.health}%`;
  $("#hungerFill").style.width = `${player.hunger}%`;
  $("#healthFill").classList.toggle("critical", player.health < 28);
  $("#hungerFill").classList.toggle("critical", player.hunger < 25);
}

function renderHeader() {
  const clock = formatClock(world.time.minutes);
  $("#dayValue").textContent = `DAY ${String(clock.day).padStart(2, "0")}`;
  $("#clockValue").textContent = clock.text;
  $("#weatherValue").textContent = clock.night ? "NIGHT" : "DAYLIGHT";
  $("#weatherIcon").textContent = clock.night ? "☾" : "☀";
}

function renderHotbar() {
  const container = $("#hotbar");
  container.innerHTML = "";
  HOTBAR.forEach((itemId, index) => {
    const item = ITEMS[itemId];
    const count = getInventoryCount(world, itemId);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `hotbar-slot${selectedSlot === index ? " active" : ""}${count <= 0 ? " empty" : ""}`;
    button.dataset.slot = String(index);
    button.innerHTML = `<span class="slot-number">${index + 1}</span><span class="slot-icon">${item.icon}</span><span class="slot-count">${count > 0 ? count : ""}</span>`;
    button.title = `${index + 1}: ${item.name} (${count})`;
    container.append(button);
  });
}

function renderInventory() {
  const container = $("#inventoryList");
  const entries = inventoryEntries();
  if (!entries.length) {
    container.innerHTML = '<div class="empty-inventory">Your pack is empty. Gather nearby resources to get started.</div>';
    return;
  }
  container.innerHTML = entries.map(([id, count]) => {
    const item = ITEMS[id];
    const eatButton = item.kind === "food" ? `<button class="eat-button" data-eat="${id}">EAT</button>` : "";
    return `<div class="inventory-row"><span class="inventory-icon">${item.icon}</span><span class="inventory-name">${item.name}<small>${item.kind.toUpperCase()}</small></span><b class="inventory-count">×${count}</b>${eatButton}</div>`;
  }).join("");
}

function renderRecipes() {
  const container = $("#recipeList");
  container.innerHTML = RECIPES.map(recipe => {
    const state = getRecipeStatus(world, recipe);
    const requirements = Object.entries(recipe.ingredients)
      .map(([id, amount]) => `${ITEMS[id].name} ${getInventoryCount(world, id)}/${amount}`)
      .join(" · ");
    return `<article class="recipe-row ${state.canCraft ? "craft-ready" : "craft-locked"}">
      <span class="recipe-icon">${recipe.icon}</span>
      <span class="recipe-info"><b>${recipe.name}</b><small>${recipe.description}</small><em>${requirements}</em></span>
      <button class="craft-button" data-craft="${recipe.id}" ${state.canCraft ? "" : "disabled"}>${state.canCraft ? "MAKE" : "LOCKED"}</button>
    </article>`;
  }).join("");
  const atBench = Boolean(getNearbyStation(world, "workbench"));
  $("#stationStatus").textContent = atBench ? "WORKBENCH NEARBY" : "HANDCRAFTING";
  $("#stationStatus").classList.toggle("bench-active", atBench);
}

function renderNearby() {
  const nearbyObject = getNearestObject(world, 2.1);
  const nearbyAnimal = getNearestAnimal(world, 2.5);
  const campfire = getNearbyStation(world, "campfire", 3.0);
  const workbench = getNearbyStation(world, "workbench", 2.5);
  const info = $("#nearbyInfo");
  let html = "";

  if (nearbyObject) {
    const objectInfo = OBJECTS[nearbyObject.type];
    const disabled = nearbyObject.type === "berry" && nearbyObject.regrow > world.time.elapsed;
    html += `<div class="nearby-row"><span class="nearby-icon">${objectInfo.icon}</span><span><b>${objectInfo.label}</b><small>${disabled ? "Berries are growing back" : "Press E to gather / mine"}</small></span><kbd>E</kbd></div>`;
    selectedObjectId = nearbyObject.id;
  } else selectedObjectId = null;

  if (nearbyAnimal) {
    html += `<div class="nearby-row animal-nearby"><span class="nearby-icon">${ANIMAL_TYPES[nearbyAnimal.type].icon}</span><span><b>${ANIMAL_TYPES[nearbyAnimal.type].name}</b><small>Press SPACE to swing at it</small></span><kbd>SPACE</kbd></div>`;
  }
  if (campfire) {
    const queued = world.cooking.reduce((sum, job) => sum + job.amount, 0);
    const rawAvailable = getInventoryCount(world, "raw_meat");
    const fireIsBusy = queued >= 3;
    html += `<div class="nearby-row station-nearby"><span class="nearby-icon">🔥</span><span><b>Campfire</b><small>${queued ? "Cooking in progress" : "Cook raw meat here"}</small></span><button class="mini-action" id="cookButton" ${rawAvailable < 1 || fireIsBusy ? "disabled" : ""}>COOK</button></div>`;
  }
  if (workbench) {
    html += '<div class="nearby-row station-nearby"><span class="nearby-icon">🧰</span><span><b>Workbench</b><small>Advanced recipes unlocked</small></span><span class="nearby-tag">READY</span></div>';
  }
  info.innerHTML = html || '<div class="nearby-empty">Nothing close enough to interact with. Explore the area.</div>';

  const selected = getHotbarItem(world, selectedSlot);
  const actionHint = $("#actionHint");
  if (actionHint) {
    actionHint.textContent = selected?.kind === "placeable"
      ? `Selected: ${selected.name}. Click nearby clear ground to place it.`
      : selected?.count
        ? `Selected: ${selected.name}. ${selected.kind === "food" ? "Press R to eat." : "Use E to gather or Space to attack."}`
        : "Choose a hotbar item or gather materials to craft.";
  }
}

function renderWorld() {
  drawWorld(ctx, canvas, world, selectedObjectId);
}

function renderAll() {
  renderHeader();
  renderVitals();
  renderHotbar();
  renderInventory();
  renderRecipes();
  renderNearby();
  renderWorld();
}

function doGather() {
  const object = getNearestObject(world, 2.1);
  if (!object) {
    updateStatus("No resource close enough. Walk beside a tree, rock, or berry bush.");
    return;
  }
  const result = harvestObject(world, object.id);
  updateStatus(result.message);
  if (result.ok) {
    toast(result.message, "success");
    saveGame();
  } else toast(result.message, "warning");
}

function doAttack() {
  const animal = getNearestAnimal(world, 2.5);
  if (!animal) {
    updateStatus("No animal in reach. Get closer before swinging.");
    return;
  }
  const result = attackAnimal(world, animal.id);
  updateStatus(result.message);
  if (result.ok) {
    toast(result.message, result.message.startsWith("Hunted") ? "success" : "normal");
    if (result.message.startsWith("Hunted")) saveGame();
  } else toast(result.message, "warning");
}

function doEat(itemId = null) {
  const order = itemId ? [itemId] : ["cooked_meat", "berries", "raw_meat"];
  const foodId = order.find(id => getInventoryCount(world, id) > 0);
  if (!foodId) {
    toast("You have no food. Find berries or hunt wildlife.", "warning");
    return;
  }
  const result = eatFood(world, foodId);
  updateStatus(result.message);
  toast(result.message, "success");
  saveGame();
  renderAll();
}

function doCraft(recipeId) {
  const result = craftItem(world, recipeId);
  updateStatus(result.message);
  toast(result.message, result.ok ? "success" : "warning");
  if (result.ok) saveGame();
  renderAll();
}

function doCook() {
  const result = cookMeat(world, 1);
  updateStatus(result.message);
  toast(result.message, result.ok ? "success" : "warning");
  renderAll();
}

function doPlace(worldX, worldY) {
  const item = HOTBAR[selectedSlot];
  if (!["campfire", "workbench"].includes(item)) return false;
  const result = placeItem(world, item, worldX, worldY);
  updateStatus(result.message);
  toast(result.message, result.ok ? "success" : "warning");
  if (result.ok) saveGame();
  renderAll();
  return true;
}

function worldClick(event) {
  const position = canvasToWorld(canvas, world, event.clientX, event.clientY);
  if (["campfire", "workbench"].includes(HOTBAR[selectedSlot])) {
    doPlace(position.x, position.y);
    return;
  }
  const nearbyObject = getNearestObject(world, 2.25);
  if (nearbyObject) {
    const result = harvestObject(world, nearbyObject.id);
    updateStatus(result.message);
    toast(result.message, result.ok ? "success" : "warning");
    if (result.ok) saveGame();
    renderAll();
    return;
  }
  const animal = getNearestAnimal(world, 2.5);
  if (animal) {
    const result = attackAnimal(world, animal.id);
    updateStatus(result.message);
    toast(result.message, result.ok ? "success" : "warning");
    renderAll();
    return;
  }
  updateStatus("Move closer to a resource or animal first.");
}

function updateMovement(dt) {
  if (gamePaused || $("#deathOverlay").classList.contains("visible")) return;
  let dx = 0, dy = 0;
  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;
  if (!dx && !dy) return;
  const length = Math.hypot(dx, dy);
  dx /= length; dy /= length;
  const speed = 4.2;
  const nextX = world.player.x + dx * speed * dt;
  const nextY = world.player.y + dy * speed * dt;
  if (dx < 0) world.player.dir = "left";
  else if (dx > 0) world.player.dir = "right";
  if (dy < 0) world.player.dir = "up";
  else if (dy > 0) world.player.dir = "down";
  if (!isBlocked(world, nextX, world.player.y)) world.player.x = nextX;
  if (!isBlocked(world, world.player.x, nextY)) world.player.y = nextY;
}

function updateGame(dt) {
  if (gamePaused || $("#deathOverlay").classList.contains("visible")) return;
  updateMovement(dt);
  const events = updateWorld(world, dt);
  for (const event of events) toast(event.message, event.tone);
  const collected = pickupDrops(world);
  if (collected) {
    updateStatus(`Picked up ${collected} dropped item${collected === 1 ? "" : "s"}.`);
    saveGame();
  }
  if (world.player.health <= 0) {
    gamePaused = true;
    $("#deathOverlay").classList.remove("hidden");
    $("#deathOverlay").classList.add("visible");
  }
}

function tick(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  updateGame(dt);
  renderAccumulator += dt;
  saveAccumulator += dt;
  if (renderAccumulator >= 1 / 24) {
    renderAccumulator = 0;
    renderAll();
  }
  if (saveAccumulator >= 12) {
    saveAccumulator = 0;
    saveGame();
  }
  requestAnimationFrame(tick);
}

function setSelectedSlot(index) {
  selectedSlot = clamp(index, 0, HOTBAR.length - 1);
  world.selectedSlot = selectedSlot;
  renderHotbar();
  renderNearby();
}

function respawn() {
  world.player.x = 45.5;
  world.player.y = 45.5;
  world.player.health = 72;
  world.player.hunger = Math.max(25, world.player.hunger - 12);
  world.player.hitCooldown = 0;
  world.player.attackCooldown = 0;
  gamePaused = false;
  $("#pauseButton").textContent = "Ⅱ PAUSE";
  $("#deathOverlay").classList.remove("visible");
  $("#deathOverlay").classList.add("hidden");
  updateStatus("You recovered at the valley edge. Your supplies are still with you.");
  saveGame();
  renderAll();
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) keys.add(key);
  if (event.repeat) return;
  if (/^[1-8]$/.test(key)) setSelectedSlot(Number(key) - 1);
  if (key === "e") doGather();
  if (key === " ") doAttack();
  if (key === "r") doEat();
  if (key === "i" || key === "tab") {
    event.preventDefault();
    switchPanel("inventory");
  }
  if (key === "c") switchPanel("crafting");
  if (key === "p") togglePause();
  if (key === "escape") closeHelp();
}

function handleKeyUp(event) { keys.delete(event.key.toLowerCase()); }

// Touch controls use the same movement and action functions as keyboard input.
document.querySelectorAll("[data-move]").forEach(button => {
  const key = ({up:"w",down:"s",left:"a",right:"d"})[button.dataset.move];
  button.addEventListener("pointerdown", event => { event.preventDefault(); button.setPointerCapture(event.pointerId); keys.add(key); });
  const release = () => keys.delete(key);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});
document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
  const action = button.dataset.action;
  if (action === "gather") doGather();
  if (action === "attack") doAttack();
  if (action === "eat") doEat();
}));
function openDrawer(panel = "inventory") {
  $("#gameDrawer").classList.remove("hidden");
  switchPanel(panel);
  $("#drawerTitle").textContent = panel === "crafting" ? "Crafting" : "Backpack";
}
$("#packButton").addEventListener("click", () => openDrawer("inventory"));
$("#craftButton").addEventListener("click", () => openDrawer("crafting"));
$("#drawerClose").addEventListener("click", () => $("#gameDrawer").classList.add("hidden"));

function switchPanel(panel) {
  currentPanel = panel;
  document.querySelectorAll("[data-panel]").forEach(button => button.classList.toggle("active", button.dataset.panel === panel));
  $("#inventoryPanel").classList.toggle("hidden", panel !== "inventory");
  $("#craftingPanel").classList.toggle("hidden", panel !== "crafting");
}

function openHelp() {
  $("#helpModal").classList.remove("hidden");
  $("#helpModal").classList.add("visible");
}
function closeHelp() {
  $("#helpModal").classList.remove("visible");
  $("#helpModal").classList.add("hidden");
}

function togglePause() {
  if ($("#deathOverlay").classList.contains("visible")) return;
  gamePaused = !gamePaused;
  $("#pauseButton").textContent = gamePaused ? "▶ RESUME" : "Ⅱ PAUSE";
  updateStatus(gamePaused ? "Simulation paused." : "Back to the wild.");
}

canvas.addEventListener("pointerdown", event => {
  if (event.button === 0) worldClick(event);
});
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", () => keys.clear());

$("#hotbar").addEventListener("click", event => {
  const button = event.target.closest("[data-slot]");
  if (button) setSelectedSlot(Number(button.dataset.slot));
});
$("#inventoryList").addEventListener("click", event => {
  const button = event.target.closest("[data-eat]");
  if (button) doEat(button.dataset.eat);
});
$("#recipeList").addEventListener("click", event => {
  const button = event.target.closest("[data-craft]");
  if (button && !button.disabled) doCraft(button.dataset.craft);
});
$("#nearbyInfo").addEventListener("click", event => {
  if (event.target.closest("#cookButton")) doCook();
});
document.querySelectorAll("[data-panel]").forEach(button => button.addEventListener("click", () => { switchPanel(button.dataset.panel); $("#drawerTitle").textContent = button.dataset.panel === "crafting" ? "Crafting" : "Backpack"; }));
$("#saveButton").addEventListener("click", () => saveGame(true));
$("#helpButton").addEventListener("click", openHelp);
$("#pauseButton").addEventListener("click", togglePause);
$("#helpClose").addEventListener("click", closeHelp);
$("#helpOk").addEventListener("click", closeHelp);
$("#eatButton").addEventListener("click", doEat);
$("#deathRespawn").addEventListener("click", respawn);
$("#newWorldButton").addEventListener("click", () => {
  if (!window.confirm("Start a completely new world? Your current local save will be replaced.")) return;
  localStorage.removeItem(SAVE_KEY);
  world = createWorld(Date.now() >>> 0);
  selectedObjectId = null;
  selectedSlot = 0;
  gamePaused = false;
  $("#deathOverlay").classList.remove("visible");
  $("#deathOverlay").classList.add("hidden");
  updateStatus("A new valley awaits. Gather wood and stone to get started.");
  renderAll();
});
$("#wipeSaveButton").addEventListener("click", () => {
  if (!window.confirm("Delete your saved world from this browser?")) return;
  localStorage.removeItem(SAVE_KEY);
  toast("Local save deleted. Reload to start fresh.", "warning");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { keys.clear(); saveGame(); }
});

selectedSlot = Number.isInteger(world.selectedSlot) ? clamp(world.selectedSlot, 0, 7) : 0;
$("#statusMessage").textContent = statusText;
$("#helpModal").classList.remove("hidden");
$("#helpModal").classList.add("visible");
renderAll();
requestAnimationFrame(tick);
