import { getDatabase } from "../../server/database.js";

const TRACKING_PATTERN = /^KF-[A-F0-9]{10}$/;

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Method not allowed." });
    }

    const trackingCode = req.query?.code;
    if (typeof trackingCode !== "string" || !TRACKING_PATTERN.test(trackingCode)) {
        return res.status(400).json({ error: "Enter a valid tracking code." });
    }
    if (!process.env.DATABASE_URL) {
        return res.status(503).json({ error: "The order database is not configured." });
    }

    let rows;
    try {
        const sql = getDatabase();
        rows = await sql.query(
            `
            SELECT
                so.tracking_code,
                so.status,
                so.created_at,
                so.fulfillment_method,
                so.delivery_region,
                so.delivery_fee_ngn,
                CASE
                    WHEN COUNT(oi.id) > 0
                     AND COUNT(oi.unit_price_ngn) = COUNT(oi.id)
                    THEN SUM(oi.quantity * oi.unit_price_ngn)
                         + COALESCE(so.delivery_fee_ngn, 0)
                    ELSE NULL
                END AS total_ngn,
                COALESCE(
                    jsonb_agg(
                        jsonb_build_object(
                            'fishType', oi.fish_type,
                            'form', oi.form,
                            'quantity', oi.quantity,
                            'unit', oi.unit,
                            'unitPriceNgn', oi.unit_price_ngn
                        )
                        ORDER BY oi.id
                    ) FILTER (WHERE oi.id IS NOT NULL),
                    '[]'::jsonb
                ) AS items
            FROM sales_orders so
            LEFT JOIN order_items oi ON oi.order_id = so.id
            WHERE so.tracking_code = $1 AND so.payment_status = 'paid'
            GROUP BY so.id
            LIMIT 1
            `,
            [trackingCode]
        );
    } catch (error) {
        console.error("Could not look up a paid order.", error);
        return res.status(503).json({
            error: "Order tracking is temporarily unavailable. Please try again.",
        });
    }

    if (rows.length === 0) {
        return res.status(404).json({
            error: "No paid order was found for that tracking code.",
        });
    }

    const order = rows[0];
    const items = Array.isArray(order.items)
        ? order.items.map((item) => {
            const quantity = Number(item.quantity);
            const unitPriceNgn =
                item.unitPriceNgn === null ? null : Number(item.unitPriceNgn);
            return {
                ...item,
                quantity,
                unitPriceNgn,
                estimatedTotal:
                    unitPriceNgn === null ? null : quantity * unitPriceNgn,
            };
        })
        : [];
    return res.status(200).json({
        order: {
            trackingCode: order.tracking_code,
            status: order.status,
            createdAt: order.created_at,
            fulfillmentMethod: order.fulfillment_method,
            region: order.delivery_region,
            deliveryFeeNgn: Number(order.delivery_fee_ngn),
            totalNgn: order.total_ngn === null ? null : Number(order.total_ngn),
            subtotalNgn:
                order.total_ngn === null
                    ? null
                    : Number(order.total_ngn) - Number(order.delivery_fee_ngn),
            items,
        },
    });
}
