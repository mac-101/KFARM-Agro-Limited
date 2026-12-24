const STATUS_DETAILS = {
    pending: {
        label: "Received",
        className: "bg-[#A6D83B]/20 text-[#1B4332]",
    },
    confirmed: {
        label: "Confirmed",
        className: "bg-[#1B4332]/10 text-[#1B4332]",
    },
    out_for_delivery: {
        label: "Out for delivery",
        className: "bg-[#13231B] text-white",
    },
    delivered: {
        label: "Delivered",
        className: "bg-[#13231B]/8 text-[#5C6760]",
    },
    cancelled: {
        label: "Cancelled",
        className: "bg-red-50 text-red-800",
    },
};

export const ORDER_STATUS_OPTIONS = [
    { value: "pending", label: "Received" },
    { value: "confirmed", label: "Confirmed" },
    { value: "out_for_delivery", label: "Out for delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
];

export function getOrderStatusLabel(status) {
    return STATUS_DETAILS[status]?.label || "Unknown";
}

export function getOrderStatusDetails(status) {
    return STATUS_DETAILS[status] || {
        label: "Unknown",
        className: "bg-[#13231B]/8 text-[#5C6760]",
    };
}
