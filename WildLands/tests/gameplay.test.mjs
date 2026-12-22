import test from "node:test";
import assert from "node:assert/strict";
import {
  addItem, attackAnimal, cookMeat, craftItem, createWorld, eatFood,
  formatClock, getInventoryCount, getNearestObject, getRecipeStatus,
  placeItem, updateWorld
} from "../src/world.js";
import { canvasToWorld } from "../src/art.js";

test("new worlds start with a valid player and starter supplies", () => {
  const world = createWorld(12345);
  assert.equal(world.player.x, 45.5);
  assert.equal(world.player.y, 45.5);
  assert.equal(world.player.health, 100);
  assert.equal(getInventoryCount(world, "berries"), 3);
  assert.equal(world.tiles.length, world.width * world.height);
});

test("crafting checks ingredients and consumes them exactly once", () => {
  const world = createWorld(12345);
  addItem(world, "wood", 1);
  const result = craftItem(world, "stone_axe");
  assert.equal(result.ok, true);
  assert.equal(getInventoryCount(world, "stone_axe"), 1);
  assert.equal(getInventoryCount(world, "wood"), 0);
  assert.equal(getInventoryCount(world, "stone"), 0);
});

test("workbench recipes stay locked until a workbench is nearby", () => {
  const world = createWorld(12345);
  const recipe = { id: "iron_axe", station: "workbench", ingredients: { wood: 1 } };
  assert.equal(getRecipeStatus(world, recipe).canCraft, false);
  world.placed.push({ id: 999, type: "workbench", x: 46.5, y: 45.5 });
  assert.equal(getRecipeStatus(world, recipe).canCraft, true);
});

test("placing a station cannot trap the player or overlap an animal", () => {
  const world = createWorld(12345);
  addItem(world, "campfire", 1);
  assert.equal(placeItem(world, "campfire", 45, 45).ok, false);
  const animal = world.animals[0];
  addItem(world, "campfire", 1);
  assert.equal(placeItem(world, "campfire", Math.floor(animal.x), Math.floor(animal.y)).ok, false);
});

test("cooking reserves raw meat and completes into cooked meat", () => {
  const world = createWorld(12345);
  world.placed.push({ id: 999, type: "campfire", x: 46.5, y: 45.5 });
  addItem(world, "raw_meat", 2);
  assert.equal(cookMeat(world, 1).ok, true);
  assert.equal(getInventoryCount(world, "raw_meat"), 1);
  for (let i = 0; i < 71; i++) updateWorld(world, 0.1);
  assert.equal(getInventoryCount(world, "cooked_meat"), 1);
});

test("eating food restores hunger and consumes one item", () => {
  const world = createWorld(12345);
  world.player.hunger = 20;
  const before = getInventoryCount(world, "berries");
  assert.equal(eatFood(world, "berries").ok, true);
  assert.equal(getInventoryCount(world, "berries"), before - 1);
  assert.equal(world.player.hunger, 34);
});

test("clock rolls into the next day correctly", () => {
  assert.deepEqual(formatClock(1440), { day: 2, text: "00:00", night: true });
});

test("canvas taps account for portrait letterboxing", () => {
  const fakeCanvas = {
    width: 960, height: 600,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 600 })
  };
  const world = { player: { x: 45.5, y: 45.5 } };
  assert.deepEqual(canvasToWorld(fakeCanvas, world, 150, 300), { x: 45, y: 45 });
});
