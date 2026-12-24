import { LoaderCircle, TriangleAlert } from "lucide-react";
import Button from "../button";
import AdminDialog from "./AdminDialog";
import { getOrderStatusLabel } from "./orderStatus";

export default function ConfirmOrderStatusDialog({
    order,
    nextStatus,
    saving,
    error,
    onCancel,
    onConfirm,
}) {
    return (
        <AdminDialog
            labelledBy="confirm-order-status-title"
            onClose={onCancel}
        >
            <div className="p-6 sm:p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#A6D83B]/25 text-[#1B4332]">
                    <TriangleAlert size={21} aria-hidden="true" />
                </span>
                <h2
                    id="confirm-order-status-title"
                    className="mt-5 text-xl font-bold text-[#13231B]"
                >
                    Confirm status update
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#526158]">
                    Update{" "}
                    <span className="font-semibold text-[#13231B]">
                        {order.trackingCode || `Order #${order.id}`}
                    </span>{" "}
                    from{" "}
                    <span className="font-semibold text-[#13231B]">
                        {getOrderStatusLabel(order.status)}
                    </span>{" "}
                    to{" "}
                    <span className="font-semibold text-[#13231B]">
                        {getOrderStatusLabel(nextStatus)}
                    </span>
                    ?
                </p>

                {error && (
                    <p
                        role="alert"
                        className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"
                    >
                        {error}
                    </p>
                )}

                <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={saving}
                        className="min-h-11 rounded-full border border-[#1B4332]/20 px-5 text-sm font-semibold text-[#34483F] transition-colors hover:bg-[#F6F2E9] disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <Button
                        as="button"
                        text={saving ? "Saving status" : "Confirm update"}
                        color="dark"
                        disabled={saving}
                        onClick={onConfirm}
                        className="min-h-11 justify-center"
                    />
                </div>
                {saving && (
                    <span className="sr-only" role="status">
                        <LoaderCircle aria-hidden="true" />
                        Updating order status
                    </span>
                )}
            </div>
        </AdminDialog>
    );
}
