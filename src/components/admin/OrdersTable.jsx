import { ChevronRight, Eye } from "lucide-react";
import ScrollReveal from "../ScrollReveal";
import OrderStatusBadge from "./OrderStatusBadge";

function formatOrderDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function formatNaira(amount) {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
    }).format(amount);
}

function itemSummary(order) {
    const firstItem = order.items[0];
    if (!firstItem) return "No items listed";
    const description = `${firstItem.form || ""} ${firstItem.fishType || "Fish"}`.trim();
    const quantity = `${firstItem.quantity} ${firstItem.unit || "kg"}`;
    const remaining = order.items.length - 1;
    return `${description} · ${quantity}${remaining > 0 ? ` + ${remaining} more` : ""}`;
}

function OrderOpenButton({ order, onOpen, compact = false }) {
    return (
        <button
            type="button"
            onClick={() => onOpen(order)}
            className={`inline-flex items-center gap-1.5 font-semibold text-[#1B4332] transition-colors hover:text-[#13231B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6D83B] ${
                compact ? "text-xs" : "text-sm"
            }`}
        >
            {compact ? (
                <>
                    View order
                    <ChevronRight size={15} aria-hidden="true" />
                </>
            ) : (
                <>
                    <Eye size={16} aria-hidden="true" />
                    View
                </>
            )}
        </button>
    );
}

export default function OrdersTable({ orders, onOpenOrder, loading }) {
    return (
        <>
            <div className={`hidden overflow-x-auto md:block ${loading ? "opacity-60" : ""}`}>
                <table className="w-full min-w-[940px] border-collapse text-left text-sm">
                    <thead className="bg-[#FAFAF7] text-[11px] uppercase tracking-[0.12em] text-[#5C6760]">
                        <tr>
                            <th scope="col" className="px-5 py-4 font-semibold">
                                Order
                            </th>
                            <th scope="col" className="px-5 py-4 font-semibold">
                                Customer
                            </th>
                            <th scope="col" className="px-5 py-4 font-semibold">
                                Items
                            </th>
                            <th scope="col" className="px-5 py-4 font-semibold">
                                Fulfillment
                            </th>
                            <th scope="col" className="px-5 py-4 font-semibold">
                                Total
                            </th>
                            <th scope="col" className="px-5 py-4 font-semibold">
                                Status
                            </th>
                            <th scope="col" className="px-5 py-4 text-right font-semibold">
                                Details
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1B4332]/8">
                        {orders.map((order, index) => (
                            <ScrollReveal
                                as="tr"
                                key={order.id}
                                delay={Math.min(index * 35, 280)}
                                className="align-middle transition-colors hover:bg-[#FAFAF7]"
                            >
                                <td className="px-5 py-4">
                                    <button
                                        type="button"
                                        onClick={() => onOpenOrder(order)}
                                        className="font-bold text-[#1B4332] hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6D83B]"
                                    >
                                        {order.trackingCode || `Order #${order.id}`}
                                    </button>
                                    <p className="mt-1 whitespace-nowrap text-xs text-[#5C6760]">
                                        {formatOrderDate(order.createdAt)}
                                    </p>
                                </td>
                                <td className="max-w-52 px-5 py-4">
                                    <p className="truncate font-semibold text-[#13231B]">
                                        {order.customerName || "Customer"}
                                    </p>
                                    <p className="mt-1 truncate text-xs text-[#5C6760]">
                                        {order.customerEmail || order.phone || "Contact unavailable"}
                                    </p>
                                </td>
                                <td className="max-w-56 px-5 py-4">
                                    <p className="line-clamp-2 text-[#31463F]">
                                        {itemSummary(order)}
                                    </p>
                                </td>
                                <td className="px-5 py-4">
                                    <p className="font-medium text-[#31463F]">
                                        {order.fulfillmentMethod === "pickup"
                                            ? "Farm pickup"
                                            : "Delivery"}
                                    </p>
                                    {order.deliveryRegion && (
                                        <p className="mt-1 text-xs text-[#5C6760]">
                                            {order.deliveryRegion}
                                        </p>
                                    )}
                                </td>
                                <td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums">
                                    {order.totalNgn == null
                                        ? "Price pending"
                                        : formatNaira(order.totalNgn)}
                                </td>
                                <td className="px-5 py-4">
                                    <OrderStatusBadge status={order.status} />
                                </td>
                                <td className="px-5 py-4 text-right">
                                    <OrderOpenButton order={order} onOpen={onOpenOrder} />
                                </td>
                            </ScrollReveal>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className={`divide-y divide-[#1B4332]/10 md:hidden ${loading ? "opacity-60" : ""}`}>
                {orders.map((order, index) => (
                    <ScrollReveal
                        as="article"
                        key={order.id}
                        delay={Math.min(index * 45, 270)}
                        className="space-y-3 px-4 py-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <button
                                    type="button"
                                    onClick={() => onOpenOrder(order)}
                                    className="break-all text-left text-sm font-bold text-[#1B4332] hover:underline"
                                >
                                    {order.trackingCode || `Order #${order.id}`}
                                </button>
                                <p className="mt-1 text-xs text-[#5C6760]">
                                    {formatOrderDate(order.createdAt)}
                                </p>
                            </div>
                            <OrderStatusBadge status={order.status} />
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="min-w-0">
                                <p className="text-[#5C6760]">Customer</p>
                                <p className="mt-1 truncate font-semibold text-[#13231B]">
                                    {order.customerName || order.customerEmail || "Customer"}
                                </p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-[#5C6760]">Order total</p>
                                <p className="mt-1 font-semibold tabular-nums text-[#13231B]">
                                    {order.totalNgn == null
                                        ? "Price pending"
                                        : formatNaira(order.totalNgn)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <p className="min-w-0 truncate text-xs text-[#5C6760]">
                                {itemSummary(order)}
                            </p>
                            <OrderOpenButton
                                order={order}
                                onOpen={onOpenOrder}
                                compact
                            />
                        </div>
                    </ScrollReveal>
                ))}
            </div>
        </>
    );
}
