import { useState } from "react";
import { Mail, MapPin, Phone, X } from "lucide-react";
import Button from "../button";
import ScrollReveal from "../ScrollReveal";
import AdminDialog from "./AdminDialog";
import OrderStatusBadge from "./OrderStatusBadge";
import { ORDER_STATUS_OPTIONS } from "./orderStatus";

function formatOrderDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat("en-NG", {
        dateStyle: "full",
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

function DetailSection({ title, children, delay = 0 }) {
    return (
        <ScrollReveal
            as="section"
            delay={delay}
            className="border-t border-[#1B4332]/10 pt-5"
        >
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C6760]">
                {title}
            </h3>
            <div className="mt-3">{children}</div>
        </ScrollReveal>
    );
}

export default function OrderDetailsDialog({
    order,
    onClose,
    onRequestStatusChange,
}) {
    const [nextStatus, setNextStatus] = useState(order.status);

    return (
        <AdminDialog
            variant="drawer"
            labelledBy="order-detail-title"
            onClose={onClose}
        >
            <header className="flex items-start justify-between gap-5 border-b border-[#1B4332]/10 px-5 py-5 sm:px-7">
                <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C6760]">
                        Order details
                    </p>
                    <h2
                        id="order-detail-title"
                        className="mt-1 break-all text-xl font-bold text-[#13231B] sm:text-2xl"
                    >
                        {order.trackingCode || `Order #${order.id}`}
                    </h2>
                    <p className="mt-1 text-sm text-[#5C6760]">
                        {formatOrderDate(order.createdAt)}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close order details"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1B4332]/10 text-[#31463F] transition-colors hover:bg-[#FAFAF7]"
                >
                    <X size={18} aria-hidden="true" />
                </button>
            </header>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <OrderStatusBadge status={order.status} />
                    <span className="rounded-full bg-[#FAFAF7] px-3 py-1.5 text-xs font-semibold capitalize text-[#31463F]">
                        Payment: {String(order.paymentStatus || "unknown").replaceAll("_", " ")}
                    </span>
                </div>

                <DetailSection title="Customer" delay={30}>
                    <p className="font-semibold text-[#13231B]">
                        {order.customerName || "Customer"}
                    </p>
                    <div className="mt-2 space-y-2 text-sm text-[#5C6760]">
                        {order.customerEmail && (
                            <a
                                href={`mailto:${order.customerEmail}`}
                                className="flex min-w-0 items-center gap-2 break-all hover:text-[#1B4332]"
                            >
                                <Mail size={15} className="shrink-0" aria-hidden="true" />
                                {order.customerEmail}
                            </a>
                        )}
                        {order.phone && (
                            <a
                                href={`tel:${order.phone}`}
                                className="flex items-center gap-2 hover:text-[#1B4332]"
                            >
                                <Phone size={15} className="shrink-0" aria-hidden="true" />
                                {order.phone}
                            </a>
                        )}
                    </div>
                </DetailSection>

                <DetailSection title="Delivery information" delay={80}>
                    <p className="font-semibold text-[#13231B]">
                        {order.fulfillmentMethod === "pickup"
                            ? "Farm pickup"
                            : "Delivery"}
                    </p>
                    {order.deliveryRegion && (
                        <p className="mt-1 text-sm text-[#5C6760]">
                            {order.deliveryRegion}
                        </p>
                    )}
                    {order.deliveryAddress && (
                        <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[#5C6760]">
                            <MapPin
                                size={16}
                                className="mt-0.5 shrink-0 text-[#1B4332]"
                                aria-hidden="true"
                            />
                            {order.deliveryAddress}
                        </p>
                    )}
                </DetailSection>

                <DetailSection title={`Items (${order.items.length})`} delay={130}>
                    <ul className="divide-y divide-[#1B4332]/10">
                        {order.items.map((item, index) => (
                            <li
                                key={`${item.fishType}-${item.form}-${index}`}
                                className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                            >
                                <div>
                                    <p className="font-semibold capitalize text-[#13231B]">
                                        {item.form} {item.fishType}
                                    </p>
                                    <p className="mt-1 text-sm text-[#5C6760]">
                                        {item.quantity} {item.unit || "kg"}
                                    </p>
                                </div>
                                <p className="whitespace-nowrap text-sm font-semibold tabular-nums text-[#31463F]">
                                    {item.estimatedTotal == null
                                        ? "Price pending"
                                        : formatNaira(item.estimatedTotal)}
                                </p>
                            </li>
                        ))}
                    </ul>
                    {order.customerNote && (
                        <div className="mt-4 rounded-xl bg-[#FAFAF7] p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C6760]">
                                Customer note
                            </p>
                            <p className="mt-2 text-sm leading-relaxed text-[#31463F]">
                                {order.customerNote}
                            </p>
                        </div>
                    )}
                </DetailSection>

                <DetailSection title="Payment summary" delay={180}>
                    <dl className="space-y-2 text-sm">
                        <div className="flex justify-between gap-4">
                            <dt className="text-[#5C6760]">Items subtotal</dt>
                            <dd className="font-medium tabular-nums">
                                {order.subtotalNgn == null
                                    ? "Pending"
                                    : formatNaira(order.subtotalNgn)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                            <dt className="text-[#5C6760]">Delivery fee</dt>
                            <dd className="font-medium tabular-nums">
                                {order.deliveryFeeNgn == null
                                    ? "Not set"
                                    : formatNaira(order.deliveryFeeNgn)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-t border-[#1B4332]/10 pt-3 text-base">
                            <dt className="font-bold">Total</dt>
                            <dd className="font-bold tabular-nums">
                                {order.totalNgn == null
                                    ? "Price pending"
                                    : formatNaira(order.totalNgn)}
                            </dd>
                        </div>
                    </dl>
                </DetailSection>
            </div>

            <footer className="border-t border-[#1B4332]/10 bg-white px-5 py-4 sm:px-7">
                <label
                    htmlFor={`next-status-${order.id}`}
                    className="mb-2 block text-xs font-semibold text-[#5C6760]"
                >
                    Change order status
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <select
                        id={`next-status-${order.id}`}
                        value={nextStatus}
                        onChange={(event) => setNextStatus(event.target.value)}
                        className="min-h-12 min-w-0 flex-1 rounded-xl border border-[#1B4332]/20 bg-white px-3 text-sm font-semibold outline-none focus:border-[#1B4332] focus:ring-2 focus:ring-[#A6D83B]/40"
                    >
                        {ORDER_STATUS_OPTIONS.map(({ value, label }) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                    <Button
                        as="button"
                        text="Review change"
                        color="dark"
                        disabled={nextStatus === order.status}
                        onClick={() =>
                            onRequestStatusChange(order, nextStatus)
                        }
                        className="min-h-12 justify-center"
                    />
                </div>
            </footer>
        </AdminDialog>
    );
}
