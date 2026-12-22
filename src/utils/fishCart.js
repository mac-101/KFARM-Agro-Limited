import { ALL_PRODUCTS } from "../data/fishProducts";

export const CART_STORAGE_KEY = "kfarm-fish-cart";
export const CART_UPDATED_EVENT = "kfarm:cart-updated";

export function getSavedCart() {
    try {
        const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
        if (!savedCart) return { items: [], error: "" };

        const parsedCart = JSON.parse(savedCart);
        if (
            !Array.isArray(parsedCart) ||
            !parsedCart.every(
                (item) =>
                    ALL_PRODUCTS.some((product) => product.id === item?.productId) &&
                    Number.isFinite(item?.quantity) &&
                    item.quantity >= 0.1
            )
        ) {
            return {
                items: [],
                error: "Saved cart data is invalid. Remove the old cart data to start a new cart.",
            };
        }

        return { items: parsedCart, error: "" };
    } catch (error) {
        return {
            items: [],
            error:
                error instanceof SyntaxError
                    ? "Saved cart data could not be read because it is invalid."
                    : "The cart could not be loaded from this browser.",
        };
    }
}

export function saveCart(items) {
    try {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
        return {
            saved: false,
            error: "Your cart could not be saved in this browser.",
        };
    }

    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    return { saved: true, error: "" };
}
