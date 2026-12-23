import { getDatabase } from "../../server/database.js";
import { readRequestBody } from "../../server/checkout.js";

const TRACKING_PATTERN = /^KF-[A-F0-9]{10}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Method not allowed." });
    }

    const body = readRequestBody(req.body);
    const trackingCode =
        typeof body?.trackingCode === "string"
            ? body.trackingCode.trim().toUpperCase()
            : "";
    const email =
        typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (
        !TRACKING_PATTERN.test(trackingCode) ||
        email.length > 254 ||
        !EMAIL_PATTERN.test(email)
    ) {
        return res.status(400).json({
            error: "Enter a valid tracking code and the email used at checkout.",
        });
    }
    if (!process.env.DATABASE_URL) {
        return res.status(503).json({ error: "The order database is not configured." });
    }

    let rows;
    try {
        const sql = getDatabase();
        rows = await sql.query(
            `
            SELECT fulfillment_method, delivery_address
            FROM sales_orders
            WHERE tracking_code = $1
              AND LOWER(BTRIM(customer_email)) = $2
              AND payment_status = 'paid'
            LIMIT 1
            `,
            [trackingCode, email]
        );
    } catch (error) {
        console.error("Could not verify order email for delivery details.", error);
        return res.status(503).json({
            error: "Delivery details are temporarily unavailable. Please try again.",
        });
    }

    if (rows.length === 0) {
        return res.status(404).json({
            error: "We couldn’t match that email to this order. Check the email and try again.",
        });
    }

    return res.status(200).json({
        location: rows[0].delivery_address,
        fulfillmentMethod: rows[0].fulfillment_method,
    });
}
