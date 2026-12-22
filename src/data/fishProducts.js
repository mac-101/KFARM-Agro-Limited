import catfishImage from "../assets/IMG-20260928-WA0195.jpg";
import tilapiaImage from "../assets/IMG-20260928-WA0184.jpg";
import dryFishImage from "../assets/IMG-20260928-WA0193.jpg";
import dryTilapiaImage from "../assets/IMG-20260928-WA0185.jpg";

export const PRODUCTS = {
    fresh: [
        {
            id: "fresh-catfish",
            name: "Fresh Catfish",
            img: catfishImage,
            copy: "Fresh catfish with a firm, meaty texture, available live or freshly dressed.",
            prices: { oneKg: 1500, fiveKg: 7000, tenKg: 13000 },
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
            prices: { oneKg: 1700, fiveKg: 8000, tenKg: 15000 },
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
            prices: { oneKg: 4000, fiveKg: 19000, tenKg: 36000 },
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
            prices: { oneKg: 3500, fiveKg: 16500, tenKg: 31000 },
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
    const pricePerKg =
        quantity >= 10
            ? product.prices.tenKg / 10
            : quantity >= 5
                ? product.prices.fiveKg / 5
                : product.prices.oneKg;

    return Math.round(pricePerKg * quantity);
};

export const getActivePriceTier = (quantity) =>
    quantity >= 10 ? 10 : quantity >= 5 ? 5 : 1;
