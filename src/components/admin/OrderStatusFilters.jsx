import {
    ArrowDownToLine,
    Check,
    ClipboardList,
    PackageCheck,
} from "lucide-react";
import ScrollReveal from "../ScrollReveal";

const FILTERS = [
    {
        status: "pending",
        label: "Received",
        countKey: "received",
        icon: ArrowDownToLine,
        description: "Needs review",
    },
    {
        status: "confirmed",
        label: "Confirmed",
        countKey: "confirmed",
        icon: Check,
        description: "Being prepared",
    },
    {
        status: "out_for_delivery",
        label: "Out for delivery",
        countKey: "outForDelivery",
        icon: PackageCheck,
        description: "On the way",
    },
    {
        status: "all",
        label: "All orders",
        countKey: "all",
        icon: ClipboardList,
        description: "Every order",
    },
];

export default function OrderStatusFilters({
    selectedStatus,
    statusCounts,
    onChange,
}) {
    return (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {FILTERS.map(({ status, label, countKey, icon: Icon, description }, index) => {
                const selected = selectedStatus === status;
                return (
                    <ScrollReveal
                        as="button"
                        key={status}
                        delay={index * 65}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(status)}
                        className={`group flex min-h-[112px] items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-4 text-left shadow-[0_4px_18px_rgba(19,35,27,0.035)] transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(19,35,27,0.08)] sm:px-5 ${
                            selected
                                ? "border-[#1B4332] ring-1 ring-[#1B4332]"
                                : "border-[#1B4332]/10"
                        }`}
                    >
                        <span className="min-w-0">
                            <span className="block text-sm font-semibold text-[#13231B]">
                                {label}
                            </span>
                            <span className="mt-1 block text-xs text-[#5C6760]">
                                {description}
                            </span>
                            <span className="mt-3 block text-2xl font-bold tabular-nums text-[#13231B]">
                                {statusCounts[countKey] ?? 0}
                            </span>
                        </span>
                        <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                selected
                                    ? "bg-[#1B4332] text-[#A6D83B]"
                                    : "bg-[#FAFAF7] text-[#1B4332]"
                            }`}
                        >
                            <Icon size={19} aria-hidden="true" />
                        </span>
                    </ScrollReveal>
                );
            })}
        </div>
    );
}
