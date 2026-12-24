import { getOrderStatusDetails } from "./orderStatus";

export default function OrderStatusBadge({ status }) {
    const details = getOrderStatusDetails(status);

    return (
        <span
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${details.className}`}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {details.label}
        </span>
    );
}
