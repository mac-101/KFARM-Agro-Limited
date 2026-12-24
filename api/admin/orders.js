import { getDatabase } from "../../server/database.js";
import { authorizeAdminRequest } from "../../server/adminAuth.js";

const PAGE_SIZE = 20;
const ORDER_FILTERS = new Set([
    "all",
    "pending",
    "confirmed",
    "out_for_delivery",
    "delivered",
    "cancelled",
]);
const FULFILLMENT_FILTERS = new Set(["all", "delivery", "pickup"]);

function normalizeItems(value) {
    if (!Array.isArray(value)) return [];
    return value.map((item) => {
        const quantity = Number(item.quantity);
        const unitPriceNgn =
            item.unitPriceNgn == null ? null : Number(item.unitPriceNgn);
        return {
            ...item,
            quantity,
            unitPriceNgn,
            estimatedTotal:
                unitPriceNgn == null ? null : quantity * unitPriceNgn,
        };
    });
}

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Method not allowed." });
    }

    let authorization;
    try {
        authorization = await authorizeAdminRequest(req);
    } catch (error) {
        console.error("Could not verify admin access for order listing.", error);
        return res.status(503).json({
            error: "Admin authentication is temporarily unavailable.",
        });
    }
    if (!authorization.ok) {
        return res
            .status(authorization.status)
            .json({ error: authorization.error });
    }

    const pageValue = req.query?.page ?? "1";
    const page =
        typeof pageValue === "string" && /^\d+$/.test(pageValue)
            ? Number(pageValue)
            : 0;
    if (!Number.isSafeInteger(page) || page < 1 || page > 100_000) {
        return res.status(400).json({ error: "Enter a valid order page." });
    }

    const status = req.query?.status ?? "all";
    if (typeof status !== "string" || !ORDER_FILTERS.has(status)) {
        return res.status(400).json({ error: "Choose a valid order status filter." });
    }
    const fulfillment = req.query?.fulfillment ?? "all";
    if (
        typeof fulfillment !== "string" ||
        !FULFILLMENT_FILTERS.has(fulfillment)
    ) {
        return res.status(400).json({
            error: "Choose a valid fulfillment filter.",
        });
    }
    const searchValue = req.query?.search ?? "";
    if (typeof searchValue !== "string" || searchValue.trim().length > 100) {
        return res.status(400).json({ error: "Enter a shorter order search." });
    }

    const filterValues = [
        status === "all" ? null : status,
        fulfillment === "all" ? null : fulfillment,
        searchValue.trim().toLowerCase() || null,
    ];
    if (!process.env.DATABASE_URL) {
        return res.status(503).json({ error: "The order database is not configured." });
    }

    try {
        const sql = getDatabase();
        const whereClause = `
            WHERE ($1::text IS NULL OR so.status = $1)
              AND ($2::text IS NULL OR so.fulfillment_method = $2)
              AND (
                    $3::text IS NULL
                    OR POSITION(
                        $3 IN LOWER(CONCAT_WS(
                            ' ',
                            so.tracking_code,
                            so.customer_name,
                            so.customer_email,
                            so.phone
                        ))
                    ) > 0
              )
        `;
        const [countRows, statusRows, orderRows] = await Promise.all([
            sql.query(
                `SELECT COUNT(*) AS total FROM sales_orders so ${whereClause}`,
                filterValues
            ),
            sql.query(`
                SELECT
                    COUNT(*) AS total,
                    COUNT(*) FILTER (WHERE status = 'pending') AS received,
                    COUNT(*) FILTER (WHERE status = 'confirmed') AS confirmed,
                    COUNT(*) FILTER (WHERE status = 'out_for_delivery') AS out_for_delivery
                FROM sales_orders
            `),
            sql.query(
                `
                SELECT
                    so.id,
                    so.tracking_code,
                    so.customer_name,
                    so.customer_email,
                    so.phone,
                    so.delivery_address,
                    so.status,
                    so.created_at,
                    so.fulfillment_method,
                    so.delivery_region,
                    so.delivery_fee_ngn,
                    so.payment_status,
                    so.customer_note,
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
                ${whereClause}
                GROUP BY so.id
                ORDER BY so.created_at DESC, so.id DESC
                LIMIT $4 OFFSET $5
                `,
                [...filterValues, PAGE_SIZE, (page - 1) * PAGE_SIZE]
            ),
        ]);

        const total = Number(countRows[0]?.total ?? 0);
        const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const counts = statusRows[0] ?? {};
        const orders = orderRows.map((row) => {
            const deliveryFeeNgn =
                row.delivery_fee_ngn == null
                    ? null
                    : Number(row.delivery_fee_ngn);
            const totalNgn =
                row.total_ngn == null ? null : Number(row.total_ngn);
            return {
                id: String(row.id),
                trackingCode: row.tracking_code,
                customerName: row.customer_name,
                customerEmail: row.customer_email,
                phone: row.phone,
                deliveryAddress: row.delivery_address,
                status: row.status,
                createdAt: row.created_at,
                fulfillmentMethod: row.fulfillment_method,
                deliveryRegion: row.delivery_region,
                deliveryFeeNgn,
                paymentStatus: row.payment_status,
                customerNote: row.customer_note,
                subtotalNgn:
                    totalNgn == null
                        ? null
                        : totalNgn - (deliveryFeeNgn ?? 0),
                totalNgn,
                items: normalizeItems(row.items),
            };
        });

        return res.status(200).json({
            orders,
            pagination: { page, pageSize: PAGE_SIZE, total, totalPages },
            statusCounts: {
                all: Number(counts.total ?? 0),
                received: Number(counts.received ?? 0),
                confirmed: Number(counts.confirmed ?? 0),
                outForDelivery: Number(counts.out_for_delivery ?? 0),
            },
        });
    } catch (error) {
        console.error("Could not retrieve admin orders.", error);
        return res.status(503).json({
            error: "Orders are temporarily unavailable. Please try again.",
        });
    }
}
