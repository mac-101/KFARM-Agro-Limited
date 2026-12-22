import { getDeliveryQuote } from "../src/data/deliveryFees.js";
import {
    FISH_PRICING,
    getUnitPrice,
} from "../src/data/fishPricing.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s().-]{7,24}$/;
const TRACKING_PATTERN = /^KF-[A-F0-9]{10}$/;
const MAX_ORDER_ITEMS = 4;

export class CheckoutInputError extends Error {}

function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseText(value, field, maxLength, required = true) {
    if (typeof value !== "string") {
        if (!required && value == null) return "";
        throw new CheckoutInputError(`${field} is required.`);
    }

    const text = value.trim();
    if (required && !text) {
        throw new CheckoutInputError(`${field} is required.`);
    }
    if (text.length > maxLength) {
        throw new CheckoutInputError(`${field} is too long.`);
    }

    return text;
}

function parseQuantity(value) {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0.1 ||
        value > 99_999_999.99 ||
        Math.abs(value * 100 - Math.round(value * 100)) > 1e-7
    ) {
        throw new CheckoutInputError("Each item quantity must be at least 0.1 kg and use no more than two decimal places.");
    }

    return value;
}

function parseItems(items) {
    if (
        !Array.isArray(items) ||
        items.length === 0 ||
        items.length > MAX_ORDER_ITEMS
    ) {
        throw new CheckoutInputError("Your cart items are invalid. Refresh your cart and try again.");
    }

    const productIds = new Set();
    const parsedItems = items.map((item) => {
        if (!isRecord(item) || typeof item.productId !== "string") {
            throw new CheckoutInputError("A cart item is invalid.");
        }

        const productId = item.productId.trim();
        const product = FISH_PRICING[productId];
        if (!product || productIds.has(productId)) {
            throw new CheckoutInputError("A cart item is not available. Refresh your cart and try again.");
        }
        productIds.add(productId);

        const quantity = parseQuantity(item.quantity);
        const unitPriceNgn = getUnitPrice(productId, quantity);
        const lineTotalKobo = Math.round(unitPriceNgn * quantity * 100);

        return {
            productId,
            fishType: product.fishType,
            form: product.form,
            quantity,
            unit: "kg",
            unitPriceNgn,
            lineTotalKobo,
        };
    });

    return parsedItems;
}

export function buildCheckoutOrder(input, trackingCode) {
    if (!isRecord(input) || !isRecord(input.customer) || !isRecord(input.fulfillment)) {
        throw new CheckoutInputError("Checkout details are incomplete.");
    }
    if (!TRACKING_PATTERN.test(trackingCode)) {
        throw new CheckoutInputError("A valid payment reference could not be created.");
    }

    const fullName = parseText(input.customer.fullName, "Full name", 150);
    const email = parseText(input.customer.email, "Email", 254).toLowerCase();
    const phone = parseText(input.customer.phone, "Phone number", 24);
    if (!EMAIL_PATTERN.test(email)) {
        throw new CheckoutInputError("Enter a valid email address for Paystack.");
    }
    if (!PHONE_PATTERN.test(phone) || phone.replace(/\D/g, "").length < 7) {
        throw new CheckoutInputError("Enter a valid phone number.");
    }

    const method = input.fulfillment.method;
    if (method !== "pickup" && method !== "delivery") {
        throw new CheckoutInputError("Choose farm pickup or delivery.");
    }

    const note = parseText(input.note ?? "", "Order note", 500, false);
    let fulfillment;
    if (method === "pickup") {
        fulfillment = {
            method,
            region: "Farm pickup",
            state: "Abia",
            town: "Asa Ukwa West",
            address: null,
            deliveryFeeNgn: 0,
        };
    } else {
        const state = parseText(input.fulfillment.state, "Delivery state", 80);
        const town = parseText(input.fulfillment.town, "LGA or town", 120);
        const address = parseText(input.fulfillment.address, "Delivery address", 500);
        const quote = getDeliveryQuote(state);
        if (!quote) {
            throw new CheckoutInputError("Delivery is not available for the selected state.");
        }

        fulfillment = {
            method,
            region: quote.region,
            state,
            town,
            address,
            deliveryFeeNgn: quote.fee,
        };
    }

    const items = parseItems(input.items);
    const subtotalKobo = items.reduce(
        (sum, item) => sum + item.lineTotalKobo,
        0
    );
    const deliveryFeeKobo = fulfillment.deliveryFeeNgn * 100;
    const totalKobo = subtotalKobo + deliveryFeeKobo;
    if (!Number.isSafeInteger(totalKobo) || totalKobo <= 0) {
        throw new CheckoutInputError("The checkout total is invalid.");
    }

    return {
        trackingCode,
        customer: { fullName, email, phone },
        fulfillment,
        note,
        items,
        subtotalKobo,
        totalKobo,
    };
}

function parseVerifiedMetadata(metadata) {
    if (typeof metadata === "string") {
        try {
            metadata = JSON.parse(metadata);
        } catch {
            throw new Error("Paystack returned invalid order metadata.");
        }
    }
    if (!isRecord(metadata) || !isRecord(metadata.order)) {
        throw new Error("Paystack returned incomplete order metadata.");
    }

    return { metadata, order: metadata.order };
}

export function buildVerifiedOrder(metadata, reference, paidAmountKobo) {
    if (!TRACKING_PATTERN.test(reference)) {
        throw new Error("The Paystack reference is invalid.");
    }

    const verifiedMetadata = parseVerifiedMetadata(metadata);
    const order = verifiedMetadata.order;
    if (
        verifiedMetadata.metadata.trackingCode !== reference ||
        order.trackingCode !== reference
    ) {
        throw new Error("The Paystack order reference did not match.");
    }
    if (!isRecord(order.customer) || !isRecord(order.fulfillment)) {
        throw new Error("Paystack returned incomplete customer or delivery details.");
    }

    const fullName = parseText(order.customer.fullName, "Customer name", 150);
    const email = parseText(order.customer.email, "Customer email", 254).toLowerCase();
    const phone = parseText(order.customer.phone, "Customer phone", 24);
    if (!EMAIL_PATTERN.test(email) || !PHONE_PATTERN.test(phone)) {
        throw new Error("Paystack returned invalid customer details.");
    }

    const method = order.fulfillment.method;
    if (method !== "pickup" && method !== "delivery") {
        throw new Error("Paystack returned an invalid delivery method.");
    }

    const state = parseText(order.fulfillment.state, "Delivery state", 80);
    const town = parseText(order.fulfillment.town, "LGA or town", 120);
    const region = parseText(order.fulfillment.region, "Delivery region", 80);
    const address =
        method === "delivery"
            ? parseText(order.fulfillment.address, "Delivery address", 500)
            : null;
    const deliveryFeeNgn = order.fulfillment.deliveryFeeNgn;
    if (
        typeof deliveryFeeNgn !== "number" ||
        !Number.isFinite(deliveryFeeNgn) ||
        deliveryFeeNgn < 0 ||
        (method === "pickup" && deliveryFeeNgn !== 0) ||
        (method === "delivery" && !getDeliveryQuote(state))
    ) {
        throw new Error("Paystack returned invalid delivery charges.");
    }

    const note = parseText(order.note ?? "", "Order note", 500, false);
    const items = parseItems(
        Array.isArray(order.items)
            ? order.items.map((item) => ({
                productId: item?.productId,
                quantity: item?.quantity,
            }))
            : null
    );
    const storedItems = items.map((item, index) => {
        const paidItem = order.items[index];
        if (
            paidItem?.fishType !== item.fishType ||
            paidItem?.form !== item.form ||
            paidItem?.unit !== "kg" ||
            typeof paidItem?.unitPriceNgn !== "number" ||
            paidItem.unitPriceNgn <= 0 ||
            !Number.isFinite(paidItem.unitPriceNgn)
        ) {
            throw new Error("Paystack returned invalid item pricing.");
        }

        const lineTotalKobo = Math.round(
            paidItem.unitPriceNgn * item.quantity * 100
        );
        if (paidItem.lineTotalKobo !== lineTotalKobo) {
            throw new Error("Paystack returned inconsistent item totals.");
        }

        return {
            ...item,
            unitPriceNgn: paidItem.unitPriceNgn,
            lineTotalKobo,
        };
    });

    const subtotalKobo = storedItems.reduce(
        (sum, item) => sum + item.lineTotalKobo,
        0
    );
    const totalKobo = subtotalKobo + Math.round(deliveryFeeNgn * 100);
    if (
        order.subtotalKobo !== subtotalKobo ||
        order.totalKobo !== totalKobo ||
        paidAmountKobo !== totalKobo
    ) {
        throw new Error("The paid amount does not match the verified order total.");
    }

    return {
        trackingCode: reference,
        customer: { fullName, email, phone },
        fulfillment: { method, region, state, town, address, deliveryFeeNgn },
        note,
        items: storedItems,
        subtotalKobo,
        totalKobo,
    };
}

export function readRequestBody(body) {
    if (isRecord(body)) return body;
    if (typeof body !== "string") return null;

    try {
        const parsed = JSON.parse(body);
        return isRecord(parsed) ? parsed : null;
    } catch {
        return null;
    }
}
