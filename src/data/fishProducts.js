import catfishImage from "../assets/IMG-20260928-WA0195.jpg";
import tilapiaImage from "../assets/IMG-20260928-WA0184.jpg";
import dryFishImage from "../assets/IMG-20260928-WA0193.jpg";
import dryTilapiaImage from "../assets/IMG-20260928-WA0185.jpg";
import { FISH_PRICING, getUnitPrice } from "./fishPricing";

export const PRODUCTS = {
    fresh: [
        {
            id: "fresh-catfish",
            name: "Fresh Catfish",
            img: catfishImage,
            copy: "Fresh catfish with a firm, meaty texture, available live or freshly dressed.",
            prices: FISH_PRICING["fresh-catfish"].prices,
            details: [
                { label: "Category", value: "Fresh fish" },
                { label: "Preparation", value: "Live or freshly dressed" },
            ],
        },
        {
            id: "fresh-tilapia",
            name: "Fresh Tilapia",
            img: tilapiaImage,
            copy: "Fresh tilapia with a mild flavor, suitable for a variety of home and commercial meals.",
            prices: FISH_PRICING["fresh-tilapia"].prices,
            details: [
                { label: "Category", value: "Fresh fish" },
                { label: "Flavor", value: "Mild and delicate" },
            ],
        },
    ],
    dry: [
        {
            id: "dry-catfish",
            name: "Dry Catfish",
            img: dryFishImage,
            copy: "Smoked and dried catfish, a convenient option for soups and stews.",
            prices: FISH_PRICING["dry-catfish"].prices,
            details: [
                { label: "Category", value: "Smoked and dried fish" },
                { label: "Preparation", value: "Smoked" },
            ],
        },
        {
            id: "dry-tilapia",
            name: "Dry Tilapia",
            img: dryTilapiaImage,
            copy: "Smoked and dried tilapia, ready to add to soups and stews.",
            prices: FISH_PRICING["dry-tilapia"].prices,
            details: [
                { label: "Category", value: "Smoked and dried fish" },
                { label: "Preparation", value: "Smoked" },
            ],
        },
    ],
};

export const ALL_PRODUCTS = Object.values(PRODUCTS).flat();
export const PRICE_TIERS = [
    { key: "oneKg", quantity: 1, label: "1 kg" },
    { key: "fiveKg", quantity: 5, label: "5 kg" },
    { key: "tenKg", quantity: 10, label: "10 kg" },
];

export const formatNaira = (price) =>
    new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
    }).format(price);

export const getEstimatedPrice = (product, quantity) => {
    const pricePerKg = getUnitPrice(product.id, quantity);

    return Math.round(pricePerKg * quantity);
};

export const getActivePriceTier = (quantity) =>
    quantity >= 10 ? 10 : quantity >= 5 ? 5 : 1;
