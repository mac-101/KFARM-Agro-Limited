export const FISH_PRICING = {
    "fresh-catfish": {
        name: "Fresh Catfish",
        fishType: "catfish",
        form: "fresh",
        prices: { oneKg: 1500, fiveKg: 7000, tenKg: 13000 },
    },
    "fresh-tilapia": {
        name: "Fresh Tilapia",
        fishType: "tilapia",
        form: "fresh",
        prices: { oneKg: 1700, fiveKg: 8000, tenKg: 15000 },
    },
    "dry-catfish": {
        name: "Dry Catfish",
        fishType: "catfish",
        form: "dry",
        prices: { oneKg: 4000, fiveKg: 19000, tenKg: 36000 },
    },
    "dry-tilapia": {
        name: "Dry Tilapia",
        fishType: "tilapia",
        form: "dry",
        prices: { oneKg: 3500, fiveKg: 16500, tenKg: 31000 },
    },
};

export function getUnitPrice(productId, quantity) {
    const prices = FISH_PRICING[productId]?.prices;
    if (!prices) return null;

    return quantity >= 10
        ? prices.tenKg / 10
        : quantity >= 5
            ? prices.fiveKg / 5
            : prices.oneKg;
}
