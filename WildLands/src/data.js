export const WORLD_WIDTH = 90;
export const WORLD_HEIGHT = 90;
export const TILE_SIZE = 24;

export const TILE = {
  grass: 0, darkGrass: 1, dirt: 2, sand: 3, water: 4, shallow: 5, stone: 6
};
export const TILE_NAMES = ["grass", "darkGrass", "dirt", "sand", "water", "shallow", "stone"];

export const ITEMS = {
  wood: { name: "Wood", icon: "🪵", kind: "material" },
  stone: { name: "Stone", icon: "🪨", kind: "material" },
  fiber: { name: "Plant Fiber", icon: "🌿", kind: "material" },
  berries: { name: "Wild Berries", icon: "🫐", kind: "food", hunger: 14 },
  raw_meat: { name: "Raw Meat", icon: "🥩", kind: "food", hunger: 8 },
  cooked_meat: { name: "Cooked Meat", icon: "🍖", kind: "food", hunger: 36, health: 8 },
  hide: { name: "Animal Hide", icon: "🟫", kind: "material" },
  copper: { name: "Copper Ore", icon: "🟠", kind: "material" },
  iron: { name: "Iron Ore", icon: "⬛", kind: "material" },
  stone_axe: { name: "Stone Axe", icon: "🪓", kind: "tool", slot: 1 },
  stone_pickaxe: { name: "Stone Pickaxe", icon: "⛏️", kind: "tool", slot: 2 },
  spear: { name: "Wooden Spear", icon: "🗡️", kind: "weapon", slot: 3 },
  campfire: { name: "Campfire Kit", icon: "🔥", kind: "placeable", slot: 4 },
  workbench: { name: "Workbench Kit", icon: "🧰", kind: "placeable", slot: 5 },
  iron_axe: { name: "Iron Axe", icon: "🪓", kind: "tool", slot: 6 },
  iron_pickaxe: { name: "Iron Pickaxe", icon: "⛏️", kind: "tool", slot: 7 }
};

export const HOTBAR = [
  "stone_axe", "stone_pickaxe", "spear", "campfire",
  "workbench", "iron_axe", "iron_pickaxe", "berries"
];

export const RECIPES = [
  { id: "stone_axe", name: "Stone Axe", icon: "🪓", station: "hand", ingredients: { wood: 5, stone: 3 }, output: 1, description: "Chops trees much faster." },
  { id: "stone_pickaxe", name: "Stone Pickaxe", icon: "⛏️", station: "hand", ingredients: { wood: 4, stone: 4 }, output: 1, description: "Breaks boulders and ore deposits." },
  { id: "spear", name: "Wooden Spear", icon: "🗡️", station: "hand", ingredients: { wood: 3, stone: 2, fiber: 2 }, output: 1, description: "A longer reach for hunting and defense." },
  { id: "campfire", name: "Campfire Kit", icon: "🔥", station: "hand", ingredients: { wood: 6, stone: 4 }, output: 1, description: "Place it, then cook raw meat nearby." },
  { id: "workbench", name: "Workbench Kit", icon: "🧰", station: "hand", ingredients: { wood: 8, stone: 4 }, output: 1, description: "Needed for stronger tools." },
  { id: "iron_axe", name: "Iron Axe", icon: "🪓", station: "workbench", ingredients: { wood: 5, stone: 2, iron: 4 }, output: 1, description: "A much stronger tree-cutting tool." },
  { id: "iron_pickaxe", name: "Iron Pickaxe", icon: "⛏️", station: "workbench", ingredients: { wood: 5, stone: 3, iron: 5 }, output: 1, description: "Mines ore and stone quickly." }
];

export const OBJECTS = {
  tree: { label: "Pine Tree", icon: "🌲", solid: true, health: 4 },
  birch: { label: "Birch Tree", icon: "🌳", solid: true, health: 4 },
  berry: { label: "Berry Bush", icon: "🫐", solid: false, health: 1 },
  pebble: { label: "Loose Stones", icon: "🪨", solid: false, health: 1 },
  boulder: { label: "Stone Boulder", icon: "🪨", solid: true, health: 5 },
  copper: { label: "Copper Deposit", icon: "🟠", solid: true, health: 6 },
  iron: { label: "Iron Deposit", icon: "⬛", solid: true, health: 7 },
  stump: { label: "Old Stump", icon: "🪵", solid: false, health: 1 },
  reed: { label: "Tall Reeds", icon: "🌾", solid: false, health: 1 }
};

export const ANIMAL_TYPES = {
  rabbit: { name: "Rabbit", icon: "🐇", health: 22, speed: 1.65, meat: [1, 2], hide: [0, 1], damage: 0, color: "#e5d7b6" },
  deer: { name: "Deer", icon: "🦌", health: 42, speed: 1.25, meat: [2, 3], hide: [1, 2], damage: 0, color: "#bd8d59" },
  boar: { name: "Wild Boar", icon: "🐗", health: 58, speed: 1.0, meat: [2, 4], hide: [1, 2], damage: 8, color: "#6f5548" }
};

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
