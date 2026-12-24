import { useEffect, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    LoaderCircle,
    Search,
} from "lucide-react";
import Button from "../../components/button";
import AdminShell from "../../components/admin/AdminShell";
import ConfirmOrderStatusDialog from "../../components/admin/ConfirmOrderStatusDialog";
import OrderDetailsDialog from "../../components/admin/OrderDetailsDialog";
import OrderStatusFilters from "../../components/admin/OrderStatusFilters";
import OrdersTable from "../../components/admin/OrdersTable";
import {
    getAdminOrders,
    updateAdminOrderStatus,
} from "../../auth/neonAuth";
import deliveryIllustration from "../../assets/3707854.jpg";

const INITIAL_STATUS_COUNTS = {
    all: 0,
    received: 0,
    confirmed: 0,
    outForDelivery: 0,
};

export default function AdminOrdersPage({
    user,
    onSignOut,
    onSessionExpired,
    signOutError,
}) {
    const [orders, setOrders] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 1,
    });
    const [statusCounts, setStatusCounts] = useState(INITIAL_STATUS_COUNTS);
    const [statusFilter, setStatusFilter] = useState("all");
    const [fulfillmentFilter, setFulfillmentFilter] = useState("all");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);
    const [completedRequestKey, setCompletedRequestKey] = useState("");
    const [ordersError, setOrdersError] = useState("");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [pendingStatusChange, setPendingStatusChange] = useState(null);
    const [statusSaveError, setStatusSaveError] = useState("");
    const [savingStatus, setSavingStatus] = useState(false);

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timeout);
    }, [searchInput]);

    const requestKey = JSON.stringify([
        page,
        statusFilter,
        fulfillmentFilter,
        search,
        refreshKey,
    ]);
    const isLoading = completedRequestKey !== requestKey;

    useEffect(() => {
        let active = true;

        getAdminOrders({
            page,
            status: statusFilter,
            fulfillment: fulfillmentFilter,
            search,
        })
            .then((result) => {
                if (!active) return;
                setOrders(result.orders);
                setPagination(result.pagination);
                setStatusCounts(result.statusCounts || INITIAL_STATUS_COUNTS);
            })
            .catch((error) => {
                if (!active) return;
                setOrdersError(error.message || "Orders could not be loaded.");
                if (error.status === 401 || error.status === 403) {
                    onSessionExpired(error);
                }
            })
            .finally(() => {
                if (active) setCompletedRequestKey(requestKey);
            });

        return () => {
            active = false;
        };
    }, [
        page,
        statusFilter,
        fulfillmentFilter,
        search,
        refreshKey,
        requestKey,
        onSessionExpired,
    ]);

    const handleStatusFilterChange = (status) => {
        setStatusFilter(status);
        setPage(1);
        setOrdersError("");
    };

    const handleStatusChangeRequest = (order, nextStatus) => {
        setStatusSaveError("");
        setPendingStatusChange({ order, nextStatus });
    };

    const handleStatusChangeConfirm = async () => {
        if (!pendingStatusChange || savingStatus) return;

        const { order, nextStatus } = pendingStatusChange;
        setSavingStatus(true);
        setStatusSaveError("");

        try {
            await updateAdminOrderStatus(String(order.id), nextStatus);
            setSelectedOrder(null);
            setPendingStatusChange(null);
            setOrdersError("");
            setRefreshKey((current) => current + 1);
        } catch (error) {
            setStatusSaveError(
                error.message || "The order status could not be updated."
            );
            if (error.status === 401 || error.status === 403) {
                onSessionExpired(error);
            }
        } finally {
            setSavingStatus(false);
        }
    };

    const handleRefresh = () => {
        setOrdersError("");
        setRefreshKey((current) => current + 1);
    };

    const startItem = pagination.total === 0 ? 0 : (page - 1) * pagination.pageSize + 1;
    const endItem = Math.min(page * pagination.pageSize, pagination.total);

    return (
        <AdminShell
            user={user}
            onSignOut={onSignOut}
            signOutError={signOutError}
        >
            <div className="space-y-6">
                <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#617067]">
                            Order management
                        </p>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#13231B] sm:text-3xl">
                            Incoming and active orders
                        </h2>
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5C6760]">
                            Review new requests, confirm preparation, and follow orders through delivery.
                        </p>
                    </div>
                    <Button
                        as="button"
                        text={isLoading ? "Refreshing" : "Refresh orders"}
                        color="dark"
                        disabled={isLoading}
                        onClick={handleRefresh}
                        className="min-h-12 self-start sm:self-auto"
                    />
                </section>

                <OrderStatusFilters
                    selectedStatus={statusFilter}
                    statusCounts={statusCounts}
                    onChange={handleStatusFilterChange}
                />

                <section className="overflow-hidden rounded-[22px] border border-[#1B4332]/10 bg-white shadow-[0_8px_32px_rgba(19,35,27,0.055)]">
                    <div className="flex flex-col gap-5 border-b border-[#1B4332]/10 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-7">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6F2E9] text-[#1B4332]">
                                <ClipboardList size={19} aria-hidden="true" />
                            </span>
                            <div>
                                <h3 className="text-lg font-bold text-[#13231B]">
                                    Order queue
                                </h3>
                                <p className="mt-0.5 text-xs text-[#69766F]">
                                    {pagination.total}{" "}
                                    {pagination.total === 1 ? "order" : "orders"} in this view
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_180px] lg:w-[min(100%,560px)]">
                            <label className="relative block">
                                <span className="sr-only">Search orders</span>
                                <Search
                                    size={17}
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69766F]"
                                />
                                <input
                                    type="search"
                                    value={searchInput}
                                    onChange={(event) => {
                                        setOrdersError("");
                                        setSearchInput(event.target.value);
                                    }}
                                    placeholder="Search code, customer, email"
                                    className="min-h-11 w-full rounded-xl border border-[#1B4332]/15 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-[#1B4332] focus:ring-2 focus:ring-[#A6D83B]/35"
                                />
                            </label>
                            <label>
                                <span className="sr-only">Filter by fulfillment</span>
                                <select
                                    value={fulfillmentFilter}
                                    onChange={(event) => {
                                        setOrdersError("");
                                        setFulfillmentFilter(event.target.value);
                                        setPage(1);
                                    }}
                                    className="min-h-11 w-full rounded-xl border border-[#1B4332]/15 bg-white px-3 text-sm font-medium text-[#34483F] outline-none focus:border-[#1B4332] focus:ring-2 focus:ring-[#A6D83B]/35"
                                >
                                    <option value="all">All fulfillment</option>
                                    <option value="delivery">Delivery</option>
                                    <option value="pickup">Farm pickup</option>
                                </select>
                            </label>
                        </div>
                    </div>

                    {ordersError && (
                        <div
                            role="alert"
                            className="mx-4 mt-4 flex flex-col gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-6 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <span>{ordersError}</span>
                            <button
                                type="button"
                                onClick={handleRefresh}
                                className="shrink-0 font-semibold underline underline-offset-2"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {isLoading && orders.length === 0 ? (
                        <div
                            role="status"
                            className="flex min-h-64 items-center justify-center gap-3 px-5 text-sm font-medium text-[#5C6760]"
                        >
                            <LoaderCircle
                                size={20}
                                className="motion-safe:animate-spin text-[#1B4332]"
                                aria-hidden="true"
                            />
                            Loading orders…
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="px-5 py-16 text-center">
                            <ClipboardList
                                size={32}
                                className="mx-auto text-[#1B4332]/60"
                                aria-hidden="true"
                            />
                            <h4 className="mt-3 font-semibold text-[#13231B]">
                                {search || statusFilter !== "all" || fulfillmentFilter !== "all"
                                    ? "No matching orders"
                                    : "No orders to display"}
                            </h4>
                            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#69766F]">
                                {search || statusFilter !== "all" || fulfillmentFilter !== "all"
                                    ? "Try changing the filters or search terms."
                                    : "New orders will appear here when they are received."}
                            </p>
                        </div>
                    ) : (
                        <OrdersTable
                            orders={orders}
                            onOpenOrder={setSelectedOrder}
                            loading={isLoading}
                        />
                    )}

                    <footer className="flex flex-col gap-3 border-t border-[#1B4332]/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <p className="text-xs text-[#69766F]">
                            Showing {startItem}–{endItem} of {pagination.total}
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setOrdersError("");
                                    setPage((current) => Math.max(1, current - 1));
                                }}
                                disabled={page <= 1 || isLoading}
                                className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#1B4332]/15 px-3 text-sm font-semibold text-[#34483F] transition-colors hover:bg-[#F6F2E9] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronLeft size={16} aria-hidden="true" />
                                Previous
                            </button>
                            <span className="min-w-16 text-center text-xs tabular-nums text-[#69766F]">
                                {page} / {pagination.totalPages}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setOrdersError("");
                                    setPage((current) =>
                                        Math.min(pagination.totalPages, current + 1)
                                    );
                                }}
                                disabled={page >= pagination.totalPages || isLoading}
                                className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#1B4332]/15 px-3 text-sm font-semibold text-[#34483F] transition-colors hover:bg-[#F6F2E9] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Next
                                <ChevronRight size={16} aria-hidden="true" />
                            </button>
                        </div>
                    </footer>
                </section>

                <section className="relative isolate flex min-h-48 items-center overflow-hidden rounded-[22px] bg-[#1B4332] px-6 py-6 text-white sm:px-8 sm:py-8">
                    <div
                        aria-hidden="true"
                        className="absolute -right-16 -top-28 -z-10 h-72 w-72 rounded-full bg-[#A6D83B]/90"
                    />
                    <div className="relative z-10 max-w-lg py-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D8EEA9]">
                            KFARM order care
                        </p>
                        <h3 className="mt-2 text-xl font-bold sm:text-2xl">
                            Every order, handled with care.
                        </h3>
                        <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75">
                            Clear updates help your customers know what happens next.
                        </p>
                    </div>
                    <img
                        src={deliveryIllustration}
                        alt=""
                        className="pointer-events-none absolute -bottom-14 right-[-2rem] w-56 max-w-[52%] mix-blend-multiply sm:-bottom-20 sm:right-5 sm:w-80"
                    />
                </section>
            </div>

            {selectedOrder && !pendingStatusChange && (
                <OrderDetailsDialog
                    key={selectedOrder.id}
                    order={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                    onRequestStatusChange={handleStatusChangeRequest}
                />
            )}

            {pendingStatusChange && (
                <ConfirmOrderStatusDialog
                    order={pendingStatusChange.order}
                    nextStatus={pendingStatusChange.nextStatus}
                    saving={savingStatus}
                    error={statusSaveError}
                    onCancel={() => {
                        if (savingStatus) return;
                        setPendingStatusChange(null);
                    }}
                    onConfirm={handleStatusChangeConfirm}
                />
            )}
        </AdminShell>
    );
}
