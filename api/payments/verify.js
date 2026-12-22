import { getDatabase } from "../../server/database.js";
import { FISH_PRICING } from "../../src/data/fishPricing.js";
import {
    buildVerifiedOrder,
    readRequestBody,
} from "../../server/checkout.js";

const TRACKING_PATTERN = /^KF-[A-F0-9]{10}$/;
const PAYSTACK_VERIFY_URL = "https://api.paystack.co/transaction/verify/";

async function savePaidOrder(sql, order) {
    const deliveryAddress =
        order.fulfillment.method === "delivery"
            ? `${order.fulfillment.town}, ${order.fulfillment.state} - ${order.fulfillment.address}`
            : null;
    const itemRows = order.items.map((item) => ({
        fish_type: item.fishType,
        form: item.form,
        quantity: item.quantity,
        unit: item.unit,
        unit_price_ngn: item.unitPriceNgn,
    }));
    const rows = await sql.query(
        `
        WITH inserted_order AS (
            INSERT INTO sales_orders (
                customer_name,
                customer_email,
                phone,
                delivery_address,
                tracking_code,
                fulfillment_method,
                delivery_region,
                delivery_fee_ngn,
                customer_note,
                payment_status
            )
            VALUES ($2, $3, $4, $5, $1, $6, $7, $8, $9, 'paid')
            ON CONFLICT (tracking_code) DO NOTHING
            RETURNING id, tracking_code, status, created_at
        ),
        inserted_items AS (
            INSERT INTO order_items (
                order_id,
                fish_type,
                form,
                quantity,
                unit,
                unit_price_ngn
            )
            SELECT
                inserted_order.id,
                item.fish_type,
                item.form,
                item.quantity,
                item.unit,
                item.unit_price_ngn
            FROM inserted_order
            CROSS JOIN LATERAL jsonb_populate_recordset(
                NULL::order_items,
                $10::jsonb
            ) AS item
            RETURNING order_id
        )
        SELECT id, tracking_code, status, created_at
        FROM inserted_order
        `,
        [
            order.trackingCode,
            order.customer.fullName,
            order.customer.email,
            order.customer.phone,
            deliveryAddress,
            order.fulfillment.method,
            order.fulfillment.region,
            order.fulfillment.deliveryFeeNgn,
            order.note || null,
            JSON.stringify(itemRows),
        ]
    );

    if (rows.length > 0) return rows[0];

    const existingRows = await sql.query(
        `
        SELECT id, tracking_code, status, created_at
        FROM sales_orders
        WHERE tracking_code = $1 AND payment_status = 'paid'
        LIMIT 1
        `,
        [order.trackingCode]
    );
    return existingRows[0] ?? null;
}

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
    const reference = body?.reference;
    if (typeof reference !== "string" || !TRACKING_PATTERN.test(reference)) {
        return res.status(400).json({ error: "A valid Paystack reference is required." });
    }

    let paystackResponse;
    try {
        paystackResponse = await fetch(
            `${PAYSTACK_VERIFY_URL}${encodeURIComponent(reference)}`,
            {
                headers: { Authorization: `Bearer ${secretKey}` },
            }
        );
    } catch (error) {
        console.error("Paystack transaction verification request failed.", error);
        return res.status(502).json({
            error: "Paystack could not be reached. Keep your reference and retry confirmation.",
        });
    }

    let paystackResult;
    try {
        paystackResult = await paystackResponse.json();
    } catch (error) {
        console.error("Paystack returned an unreadable verification response.", error);
        return res.status(502).json({
            error: "Paystack returned an invalid response. Keep your reference and retry confirmation.",
        });
    }

    if (!paystackResponse.ok || !paystackResult?.status) {
        console.error("Paystack transaction verification failed.", {
            status: paystackResponse.status,
            message: paystackResult?.message,
        });
        return res.status(502).json({
            error: "Paystack could not verify this payment. Keep your reference and retry confirmation.",
        });
    }

    const payment = paystackResult.data;
    if (
        payment?.status !== "success" ||
        payment.reference !== reference ||
        payment.currency !== "NGN" ||
        !Number.isSafeInteger(payment.amount)
    ) {
        return res.status(409).json({
            error: "Payment is not verified as successful yet. Your order has not been saved.",
        });
    }

    let order;
    try {
        order = buildVerifiedOrder(
            payment.metadata,
            reference,
            payment.amount
        );
    } catch (error) {
        console.error("Verified Paystack order metadata was rejected.", error);
        return res.status(409).json({
            error: "The verified payment did not match its checkout details. Contact KFARM with your Paystack reference.",
        });
    }

    let savedOrder;
    try {
        const sql = getDatabase();
        savedOrder = await savePaidOrder(sql, order);
    } catch (error) {
        console.error("Paid order could not be saved to Neon.", error);
        return res.status(503).json({
            error: "Payment succeeded, but the order could not be saved yet. Keep your reference and retry confirmation.",
        });
    }

    if (!savedOrder) {
        return res.status(503).json({
            error: "Payment succeeded, but the order could not be confirmed yet. Keep your reference and retry.",
        });
    }

    return res.status(200).json({
        order: {
            trackingCode: savedOrder.tracking_code,
            status: savedOrder.status,
            createdAt: savedOrder.created_at,
            fulfillmentMethod: order.fulfillment.method,
            region: order.fulfillment.region,
            deliveryFeeNgn: order.fulfillment.deliveryFeeNgn,
            subtotalNgn: order.subtotalKobo / 100,
            totalNgn: order.totalKobo / 100,
            items: order.items.map((item) => ({
                productId: item.productId,
                productName: FISH_PRICING[item.productId].name,
                fishType: item.fishType,
                form: item.form,
                quantity: item.quantity,
                unitPriceNgn: item.unitPriceNgn,
                estimatedTotal: item.lineTotalKobo / 100,
            })),
        },
    });
}
