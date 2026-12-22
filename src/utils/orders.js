export const ORDERS_STORAGE_KEY = "kfarm-fish-orders";

export function getSavedOrder(trackingCode) {
    if (!trackingCode) return { order: null, error: "" };

    try {
        const savedOrders = window.localStorage.getItem(ORDERS_STORAGE_KEY);
        if (!savedOrders) return { order: null, error: "" };

        const orders = JSON.parse(savedOrders);
        if (
            !Array.isArray(orders) ||
            !orders.every((order) => typeof order?.trackingCode === "string")
        ) {
            return {
                order: null,
                error: "Saved order data is invalid in this browser.",
            };
        }

        return {
            order: orders.find((order) => order.trackingCode === trackingCode) ?? null,
            error: "",
        };
    } catch (error) {
        return {
            order: null,
            error:
                error instanceof SyntaxError
                    ? "Saved order data could not be read because it is invalid."
                    : "The saved order could not be loaded in this browser.",
        };
    }
}

export function saveOrder(order) {
    try {
        const savedOrders = window.localStorage.getItem(ORDERS_STORAGE_KEY);
        const orders = savedOrders ? JSON.parse(savedOrders) : [];
        if (
            !Array.isArray(orders) ||
            !orders.every((savedOrder) => typeof savedOrder?.trackingCode === "string")
        ) {
            return {
                saved: false,
                error: "Saved order data is invalid. It must be cleared before checkout.",
            };
        }

        if (orders.some((savedOrder) => savedOrder.trackingCode === order.trackingCode)) {
            return { saved: true, error: "" };
        }

        window.localStorage.setItem(
            ORDERS_STORAGE_KEY,
            JSON.stringify([...orders, order])
        );
        return { saved: true, error: "" };
    } catch {
        return {
            saved: false,
            error: "The order could not be saved in this browser.",
        };
    }
}
