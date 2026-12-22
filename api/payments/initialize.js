import { randomBytes } from "node:crypto";
import { getDatabase } from "../../server/database.js";
import {
    buildCheckoutOrder,
    CheckoutInputError,
    readRequestBody,
} from "../../server/checkout.js";

const PAYSTACK_INITIALIZE_URL = "https://api.paystack.co/transaction/initialize";

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Method not allowed." });
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey || !secretKey.startsWith("sk_test_")) {
        return res.status(503).json({
            error: "Paystack test mode is not configured. Set PAYSTACK_SECRET_KEY to a test key in the server environment.",
        });
    }
    if (!process.env.DATABASE_URL) {
        return res.status(503).json({
            error: "The order database is not configured. Set DATABASE_URL in the server environment.",
        });
    }

    const body = readRequestBody(req.body);
    if (!body) {
        return res.status(400).json({ error: "Checkout details must be valid JSON." });
    }

    const trackingCode = `KF-${randomBytes(5).toString("hex").toUpperCase()}`;
    let order;
    try {
        order = buildCheckoutOrder(body, trackingCode);
    } catch (error) {
        if (error instanceof CheckoutInputError) {
            return res.status(400).json({ error: error.message });
        }
        console.error("Could not validate checkout order.", error);
        return res.status(400).json({ error: "Checkout details are invalid." });
    }

    try {
        const sql = getDatabase();
        await sql`
            SELECT customer_email, fulfillment_method, delivery_fee_ngn,
                   delivery_region, customer_note, payment_status
            FROM sales_orders
            LIMIT 0
        `;
        await sql`
            SELECT order_id, fish_type, form, quantity, unit_price_ngn
            FROM order_items
            LIMIT 0
        `;
    } catch (error) {
        console.error("Checkout database readiness check failed.", error);
        return res.status(503).json({
            error: "The order database is not ready. Check DATABASE_URL and run the checkout migration before accepting payment.",
        });
    }

    let paystackResponse;
    try {
        paystackResponse = await fetch(PAYSTACK_INITIALIZE_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${secretKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email: order.customer.email,
                amount: order.totalKobo,
                currency: "NGN",
                reference: order.trackingCode,
                metadata: {
                    trackingCode: order.trackingCode,
                    order,
                },
            }),
        });
    } catch (error) {
        console.error("Paystack transaction initialization request failed.", error);
        return res.status(502).json({
            error: "Paystack could not be reached. Please try again.",
        });
    }

    let paystackResult;
    try {
        paystackResult = await paystackResponse.json();
    } catch (error) {
        console.error("Paystack returned an unreadable initialization response.", error);
        return res.status(502).json({
            error: "Paystack returned an invalid response. Please try again.",
        });
    }

    if (
        !paystackResponse.ok ||
        !paystackResult?.status ||
        typeof paystackResult.data?.access_code !== "string"
    ) {
        console.error("Paystack declined transaction initialization.", {
            status: paystackResponse.status,
            message: paystackResult?.message,
        });
        return res.status(502).json({
            error: "Paystack could not start payment. Please check the test account and try again.",
        });
    }

    return res.status(200).json({
        accessCode: paystackResult.data.access_code,
        reference: order.trackingCode,
        amountKobo: order.totalKobo,
    });
}
