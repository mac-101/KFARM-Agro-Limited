import assert from "node:assert/strict";
import test from "node:test";
import {
    buildCheckoutOrder,
    buildVerifiedOrder,
    CheckoutInputError,
} from "../server/checkout.js";

const reference = "KF-9F3A07C2BD";
const deliveryInput = {
    customer: {
        fullName: "Test Customer",
        email: "customer@example.com",
        phone: "+234 911 538 0670",
    },
    fulfillment: {
        method: "delivery",
        state: "Anambra",
        town: "Awka",
        address: "1 Test Road",
    },
    items: [{ productId: "fresh-catfish", quantity: 5 }],
};

test("server calculates Paystack amount from current catalog rates and delivery state", () => {
    const order = buildCheckoutOrder(
        {
            ...deliveryInput,
            total: 1,
            deliveryFee: 0,
            items: [
                {
                    productId: "fresh-catfish",
                    quantity: 5,
                    unitPriceNgn: 1,
                },
            ],
        },
        reference
    );

    assert.equal(order.items[0].unitPriceNgn, 1400);
    assert.equal(order.subtotalKobo, 700000);
    assert.equal(order.fulfillment.deliveryFeeNgn, 2500);
    assert.equal(order.totalKobo, 950000);
});

test("checkout rejects unknown fish and invalid delivery destinations", () => {
    assert.throws(
        () =>
            buildCheckoutOrder(
                {
                    ...deliveryInput,
                    items: [{ productId: "unknown-fish", quantity: 1 }],
                },
                reference
            ),
        CheckoutInputError
    );
    assert.throws(
        () =>
            buildCheckoutOrder(
                {
                    ...deliveryInput,
                    fulfillment: { ...deliveryInput.fulfillment, state: "Atlantis" },
                },
                reference
            ),
        CheckoutInputError
    );
});

test("payment verification rejects totals that differ from the Paystack amount", () => {
    const order = buildCheckoutOrder(deliveryInput, reference);
    const metadata = {
        trackingCode: reference,
        order: {
            ...order,
            items: order.items.map((item) => ({
                ...item,
                lineTotalKobo: item.lineTotalKobo,
            })),
        },
    };

    assert.equal(
        buildVerifiedOrder(metadata, reference, order.totalKobo).trackingCode,
        reference
    );
    assert.throws(() =>
        buildVerifiedOrder(metadata, reference, order.totalKobo + 100)
    );
});
