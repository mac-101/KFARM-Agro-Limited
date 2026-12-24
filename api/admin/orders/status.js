import { readRequestBody } from "../../../server/checkout.js";
import { authorizeAdminRequest } from "../../../server/adminAuth.js";
import { getDatabase } from "../../../server/database.js";

const ALLOWED_STATUSES = new Set([
    "pending",
    "confirmed",
    "out_for_delivery",
    "delivered",
    "cancelled",
]);

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "PATCH") {
        res.setHeader("Allow", "PATCH");
        return res.status(405).json({ error: "Method not allowed." });
    }

    let authorization;
    try {
        authorization = await authorizeAdminRequest(req);
    } catch (error) {
        console.error("Could not verify admin access for order update.", error);
        return res.status(503).json({
            error: "Admin authentication is temporarily unavailable.",
        });
    }
    if (!authorization.ok) {
        return res
            .status(authorization.status)
            .json({ error: authorization.error });
    }

    const body = readRequestBody(req.body);
    const orderId =
        typeof body?.id === "string" || typeof body?.id === "number"
            ? String(body.id)
            : "";
    const status = body?.status;
    if (!/^[1-9]\d{0,18}$/.test(orderId) || !ALLOWED_STATUSES.has(status)) {
        return res.status(400).json({ error: "Enter a valid order and status." });
    }
    if (!process.env.DATABASE_URL) {
        return res.status(503).json({ error: "The order database is not configured." });
    }

    try {
        const sql = getDatabase();
        const rows = await sql.query(
            `
            UPDATE sales_orders
            SET status = $2
            WHERE id = $1::bigint
            RETURNING id, tracking_code, status
            `,
            [orderId, status]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: "That order could not be found." });
        }
        return res.status(200).json({
            order: {
                id: String(rows[0].id),
                trackingCode: rows[0].tracking_code,
                status: rows[0].status,
            },
        });
    } catch (error) {
        console.error("Could not update admin order status.", error);
        return res.status(503).json({
            error: "Order status could not be updated. Please try again.",
        });
    }
}
