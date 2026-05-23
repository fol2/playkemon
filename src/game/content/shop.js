export const SHOP_ITEMS = Object.freeze([
  {
    id: "blaster",
    name: "Blaster Coil",
    category: "Shooting",
    price: 45,
    description: "Faster shots and stronger blasts.",
    maxLevel: 5,
    target: ["upgrades", "blaster"],
    amount: 1
  },
  {
    id: "engine",
    name: "Racing Engine",
    category: "Racing",
    price: 50,
    description: "Higher top speed and better boost.",
    maxLevel: 5,
    target: ["upgrades", "engine"],
    amount: 1
  },
  {
    id: "seed_pack",
    name: "Seed Pack",
    category: "Gardening",
    price: 18,
    description: "Adds four seeds for the garden.",
    target: ["inventory", "seeds"],
    amount: 4
  },
  {
    id: "watering_can",
    name: "Copper Can",
    category: "Gardening",
    price: 38,
    description: "Water grows crops more quickly.",
    maxLevel: 5,
    target: ["upgrades", "wateringCan"],
    amount: 1
  },
  {
    id: "kibble",
    name: "Kibble Tin",
    category: "Pet",
    price: 20,
    description: "Adds three meals for Piko.",
    target: ["inventory", "food"],
    amount: 3
  },
  {
    id: "treats",
    name: "Treat Pouch",
    category: "Pet",
    price: 28,
    description: "Adds two treats for play rewards.",
    target: ["inventory", "treats"],
    amount: 2
  },
  {
    id: "pet_bed",
    name: "Cosy Bed",
    category: "Pet",
    price: 55,
    description: "Restores more energy while resting.",
    maxLevel: 5,
    target: ["upgrades", "petBed"],
    amount: 1
  },
  {
    id: "charm",
    name: "Lucky Charm",
    category: "All",
    price: 70,
    description: "Small coin bonus across every mode.",
    maxLevel: 5,
    target: ["upgrades", "charm"],
    amount: 1
  }
]);

export function getShopItem(itemId) {
  return SHOP_ITEMS.find((item) => item.id === itemId) || null;
}
