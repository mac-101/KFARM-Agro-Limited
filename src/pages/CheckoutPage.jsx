import { useState } from "react";
import { ArrowLeft, CheckCircle2, MapPin, Truck } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import {
    ALL_PRODUCTS,
    formatNaira,
    getEstimatedPrice,
} from "../data/fishProducts";
import {
    DELIVERY_REGIONS,
    getDeliveryQuote,
} from "../data/deliveryFees";
import {
    getSavedCart,
    saveCart as persistCart,
} from "../utils/fishCart";
import { getSavedOrder, saveOrder } from "../utils/orders";

function createTrackingCode() {
    const randomBytes = new Uint8Array(4);
    window.crypto.getRandomValues(randomBytes);
    const suffix = Array.from(randomBytes, (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("").toUpperCase();
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");

    return `KF-${date}-${suffix}`;
}

function CheckoutPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [initialCart] = useState(getSavedCart);
    const [cart] = useState(initialCart.items);
    const [cartError] = useState(initialCart.error);
    const [initialOrder] = useState(() =>
        getSavedOrder(searchParams.get("tracking"))
    );
    const [confirmation, setConfirmation] = useState(initialOrder.order);
    const [formError, setFormError] = useState(initialOrder.error);
    const [confirmationWarning, setConfirmationWarning] = useState("");
    const [fulfillment, setFulfillment] = useState("");
    const [customer, setCustomer] = useState({
        fullName: "",
        phone: "",
        state: "",
        town: "",
        address: "",
        note: "",
    });

    const updateCustomer = (field, value) => {
        setCustomer((current) => ({ ...current, [field]: value }));
    };

    const subtotal = cart.reduce((sum, item) => {
        const product = ALL_PRODUCTS.find((entry) => entry.id === item.productId);
        return product ? sum + getEstimatedPrice(product, item.quantity) : sum;
    }, 0);

    const deliveryQuote =
        fulfillment === "delivery" ? getDeliveryQuote(customer.state) : null;
    const deliveryFee =
        fulfillment === "pickup" ? 0 : deliveryQuote?.fee ?? null;
    const total = deliveryFee === null ? null : subtotal + deliveryFee;

    const handleSubmit = (event) => {
        event.preventDefault();
        setFormError("");
        setConfirmationWarning("");

        if (cart.length === 0) {
            setFormError("Your cart is empty. Add fish before checking out.");
            return;
        }
        if (!fulfillment || total === null) {
            setFormError("Choose pickup or a delivery state to calculate your total.");
            return;
        }

        let trackingCode;
        try {
            trackingCode = createTrackingCode();
        } catch {
            setFormError("A tracking reference could not be created. Please try again.");
            return;
        }

        const order = {
            trackingCode,
            createdAt: new Date().toISOString(),
            status: "pending_confirmation",
            payment: {
                provider: "paystack",
                status: "not_integrated",
                reference: null,
            },
            customer: {
                fullName: customer.fullName.trim(),
                phone: customer.phone.trim(),
                state: fulfillment === "pickup" ? "Abia" : customer.state,
                town:
                    fulfillment === "pickup"
                        ? "Asa Ukwa West"
                        : customer.town.trim(),
                address:
                    fulfillment === "pickup"
                        ? "Farm pickup"
                        : customer.address.trim(),
                note: customer.note.trim(),
            },
            fulfillment: {
                method: fulfillment,
                region:
                    fulfillment === "pickup"
                        ? "Farm pickup"
                        : deliveryQuote.region,
                deliveryFee,
            },
            items: cart.map((item) => {
                const product = ALL_PRODUCTS.find(
                    (entry) => entry.id === item.productId
                );
                return {
                    productId: item.productId,
                    productName: product?.name ?? item.productId,
                    quantity: item.quantity,
                    estimatedTotal: product
                        ? getEstimatedPrice(product, item.quantity)
                        : 0,
                };
            }),
            subtotal,
            deliveryFee,
            total,
        };

        const saveResult = saveOrder(order);
        if (!saveResult.saved) {
            setFormError(saveResult.error);
            return;
        }

        const clearCartResult = persistCart([]);
        if (!clearCartResult.saved) {
            setConfirmationWarning(
                "Your order reference was saved, but this browser could not clear the cart."
            );
        }

        setConfirmation(order);
        setSearchParams({ tracking: trackingCode }, { replace: true });
    };

    if (confirmation) {
        return (
            <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
                <div className="mx-auto max-w-3xl px-6 md:px-10">
                    <div className="rounded-3xl border border-[#13231B]/10 bg-white p-6 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:p-10">
                        <CheckCircle2 className="text-[#1B4332]" size={42} />
                        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6760]">
                            Checkout complete
                        </p>
                        <h1 className="mt-2 text-3xl font-bold text-[#13231B]">
                            Your order reference is ready.
                        </h1>
                        <p className="mt-3 text-sm leading-relaxed text-[#5C6760]">
                            This prototype stores order details in this browser only. KFARM cannot view or track the order until the database is connected.
                        </p>
                        <div className="mt-6 rounded-2xl bg-[#FAFAF7] p-5">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6760]">
                                Tracking reference
                            </p>
                            <p className="mt-2 break-all text-xl font-bold tracking-wide text-[#13231B]">
                                {confirmation.trackingCode}
                            </p>
                        </div>
                        <div className="mt-5 rounded-2xl border border-[#13231B]/10 p-5">
                            <h2 className="font-semibold text-[#13231B]">Order summary</h2>
                            <ul className="mt-3 space-y-2">
                                {confirmation.items.map((item) => (
                                    <li
                                        key={item.productId}
                                        className="flex justify-between gap-3 text-sm"
                                    >
                                        <span className="text-[#5C6760]">
                                            {item.productName} · {item.quantity} kg
                                        </span>
                                        <span className="shrink-0 font-medium text-[#13231B]">
                                            {formatNaira(item.estimatedTotal)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-4 space-y-2 border-t border-[#13231B]/10 pt-4 text-sm">
                                <p className="flex justify-between gap-3">
                                    <span className="text-[#5C6760]">
                                        {confirmation.fulfillment.method === "pickup"
                                            ? "Farm pickup"
                                            : `${confirmation.fulfillment.region} delivery`}
                                    </span>
                                    <span className="font-medium text-[#13231B]">
                                        {confirmation.deliveryFee === 0
                                            ? "Free"
                                            : formatNaira(confirmation.deliveryFee)}
                                    </span>
                                </p>
                                <p className="flex justify-between gap-3 font-semibold text-[#13231B]">
                                    <span>Estimated total</span>
                                    <span>{formatNaira(confirmation.total)}</span>
                                </p>
                            </div>
                        </div>
                        {confirmationWarning && (
                            <p role="alert" className="mt-4 text-sm text-amber-800">
                                {confirmationWarning}
                            </p>
                        )}
                        <div className="mt-6 flex flex-wrap gap-3">
                            <a
                                href="/varieties-wholesale"
                                className="inline-flex items-center justify-center rounded-full bg-[#13231B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E3A2C]"
                            >
                                Continue shopping
                            </a>
                            <a
                                href="/cart"
                                className="inline-flex items-center justify-center rounded-full border border-[#13231B]/15 px-6 py-3 text-sm font-semibold text-[#13231B] transition-colors hover:bg-[#FAFAF7]"
                            >
                                View cart
                            </a>
                        </div>
                        <p className="mt-6 text-xs leading-relaxed text-[#5C6760]">
                            Paystack is not connected yet; no payment was taken. These delivery rates are temporary estimates and should be confirmed before launch.
                        </p>
                    </div>
                </div>
            </section>
        );
    }

    if (searchParams.has("tracking")) {
        return (
            <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
                <div className="mx-auto max-w-3xl px-6 md:px-10">
                    <p role="alert" className="rounded-2xl bg-white p-6 text-[#5C6760]">
                        {formError || "That tracking reference is not saved in this browser."}
                    </p>
                    <a href="/cart" className="mt-5 inline-flex font-semibold text-[#1B4332]">
                        Return to cart
                    </a>
                </div>
            </section>
        );
    }

    if (cartError || cart.length === 0) {
        return (
            <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
                <div className="mx-auto max-w-3xl px-6 md:px-10">
                    <p role={cartError ? "alert" : "status"} className="rounded-2xl bg-white p-6 text-[#5C6760]">
                        {cartError || "Your cart is empty. Add fish before checking out."}
                    </p>
                    <a href="/cart" className="mt-5 inline-flex font-semibold text-[#1B4332]">
                        Return to cart
                    </a>
                </div>
            </section>
        );
    }

    return (
        <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
            <div className="mx-auto max-w-5xl px-6 md:px-10">
                <a
                    href="/cart"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] transition-colors hover:text-[#A6D83B]"
                >
                    <ArrowLeft size={17} />
                    Back to cart
                </a>

                <div className="mt-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6760]">
                        No account needed
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-[#13231B] md:text-4xl">
                        Checkout
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5C6760]">
                        Add your contact details and choose farm pickup or delivery. Delivery estimates are currently based on Nigerian regions.
                    </p>
                </div>

                {formError && (
                    <p role="alert" className="mt-6 text-sm text-red-700">
                        {formError}
                    </p>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]"
                >
                    <div className="space-y-6">
                        <section className="rounded-3xl border border-[#13231B]/10 bg-white p-5 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:p-7">
                            <h2 className="text-lg font-bold text-[#13231B]">
                                Your contact details
                            </h2>
                            <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                <label className="text-sm font-medium text-[#13231B]">
                                    Full name
                                    <input
                                        required
                                        autoComplete="name"
                                        value={customer.fullName}
                                        onChange={(event) =>
                                            updateCustomer("fullName", event.target.value)
                                        }
                                        className="mt-2 w-full rounded-xl border border-[#13231B]/15 bg-white px-4 py-3 font-normal outline-none transition focus:border-[#1B4332]"
                                    />
                                </label>
                                <label className="text-sm font-medium text-[#13231B]">
                                    Phone number
                                    <input
                                        required
                                        type="tel"
                                        autoComplete="tel"
                                        value={customer.phone}
                                        onChange={(event) =>
                                            updateCustomer("phone", event.target.value)
                                        }
                                        className="mt-2 w-full rounded-xl border border-[#13231B]/15 bg-white px-4 py-3 font-normal outline-none transition focus:border-[#1B4332]"
                                    />
                                </label>
                            </div>
                        </section>

                        <section className="rounded-3xl border border-[#13231B]/10 bg-white p-5 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:p-7">
                            <h2 className="text-lg font-bold text-[#13231B]">
                                How would you like to receive your order?
                            </h2>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <label className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
                                    fulfillment === "pickup"
                                        ? "border-[#1B4332] bg-[#A6D83B]/15"
                                        : "border-[#13231B]/10 hover:border-[#13231B]/30"
                                }`}>
                                    <input
                                        className="sr-only"
                                        type="radio"
                                        name="fulfillment"
                                        value="pickup"
                                        required
                                        checked={fulfillment === "pickup"}
                                        onChange={() => setFulfillment("pickup")}
                                    />
                                    <span className="flex items-center gap-2 font-semibold text-[#13231B]">
                                        <MapPin size={17} />
                                        Farm pickup
                                    </span>
                                    <span className="mt-2 block text-sm text-[#5C6760]">
                                        Free · Market Square, Ezendioma, Asa Ukwa West, Abia State
                                    </span>
                                </label>
                                <label className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
                                    fulfillment === "delivery"
                                        ? "border-[#1B4332] bg-[#A6D83B]/15"
                                        : "border-[#13231B]/10 hover:border-[#13231B]/30"
                                }`}>
                                    <input
                                        className="sr-only"
                                        type="radio"
                                        name="fulfillment"
                                        value="delivery"
                                        required
                                        checked={fulfillment === "delivery"}
                                        onChange={() => setFulfillment("delivery")}
                                    />
                                    <span className="flex items-center gap-2 font-semibold text-[#13231B]">
                                        <Truck size={17} />
                                        Deliver to me
                                    </span>
                                    <span className="mt-2 block text-sm text-[#5C6760]">
                                        Choose your Nigerian state to calculate the estimate.
                                    </span>
                                </label>
                            </div>

                            {fulfillment === "pickup" && (
                                <p className="mt-4 rounded-xl bg-[#FAFAF7] p-4 text-sm text-[#5C6760]">
                                    Pickup has no delivery charge. We’ll confirm the pickup time after the order is recorded.
                                </p>
                            )}

                            {fulfillment === "delivery" && (
                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <label className="text-sm font-medium text-[#13231B]">
                                        State
                                        <select
                                            required
                                            autoComplete="address-level1"
                                            value={customer.state}
                                            onChange={(event) =>
                                                updateCustomer("state", event.target.value)
                                            }
                                            className="mt-2 w-full rounded-xl border border-[#13231B]/15 bg-white px-4 py-3 font-normal outline-none transition focus:border-[#1B4332]"
                                        >
                                            <option value="">Select a state</option>
                                            {DELIVERY_REGIONS.map((region) => (
                                                <optgroup key={region.name} label={region.name}>
                                                    {region.states.map((state) => (
                                                        <option key={state} value={state}>
                                                            {state}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="text-sm font-medium text-[#13231B]">
                                        LGA or town
                                        <input
                                            required
                                            autoComplete="address-level2"
                                            value={customer.town}
                                            onChange={(event) =>
                                                updateCustomer("town", event.target.value)
                                            }
                                            className="mt-2 w-full rounded-xl border border-[#13231B]/15 bg-white px-4 py-3 font-normal outline-none transition focus:border-[#1B4332]"
                                        />
                                    </label>
                                    <label className="text-sm font-medium text-[#13231B] sm:col-span-2">
                                        Delivery address
                                        <textarea
                                            required
                                            autoComplete="street-address"
                                            rows={3}
                                            value={customer.address}
                                            onChange={(event) =>
                                                updateCustomer("address", event.target.value)
                                            }
                                            className="mt-2 w-full resize-y rounded-xl border border-[#13231B]/15 bg-white px-4 py-3 font-normal outline-none transition focus:border-[#1B4332]"
                                        />
                                    </label>
                                </div>
                            )}

                            <label className="mt-5 block text-sm font-medium text-[#13231B]">
                                Order note <span className="font-normal text-[#5C6760]">(optional)</span>
                                <textarea
                                    rows={2}
                                    value={customer.note}
                                    onChange={(event) =>
                                        updateCustomer("note", event.target.value)
                                    }
                                    className="mt-2 w-full resize-y rounded-xl border border-[#13231B]/15 bg-white px-4 py-3 font-normal outline-none transition focus:border-[#1B4332]"
                                />
                            </label>
                        </section>
                    </div>

                    <aside className="rounded-3xl border border-[#13231B]/10 bg-white p-6 shadow-[0_8px_30px_rgba(19,35,27,0.06)]">
                        <h2 className="text-lg font-bold text-[#13231B]">Order summary</h2>
                        <ul className="mt-4 space-y-3 border-b border-[#13231B]/10 pb-4">
                            {cart.map((item) => {
                                const product = ALL_PRODUCTS.find(
                                    (entry) => entry.id === item.productId
                                );
                                return (
                                    <li
                                        key={item.productId}
                                        className="flex justify-between gap-3 text-sm"
                                    >
                                        <span className="text-[#5C6760]">
                                            {product?.name ?? item.productId} · {item.quantity} kg
                                        </span>
                                        <span className="shrink-0 font-medium text-[#13231B]">
                                            {product
                                                ? formatNaira(getEstimatedPrice(product, item.quantity))
                                                : ""}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                        <div className="mt-4 space-y-3 text-sm">
                            <div className="flex justify-between gap-3">
                                <span className="text-[#5C6760]">Fish subtotal</span>
                                <span className="font-medium text-[#13231B]">
                                    {formatNaira(subtotal)}
                                </span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="text-[#5C6760]">Delivery</span>
                                <span className="font-medium text-[#13231B]">
                                    {deliveryFee === null
                                        ? "Choose a state"
                                        : deliveryFee === 0
                                            ? "Free"
                                            : formatNaira(deliveryFee)}
                                </span>
                            </div>
                            {deliveryQuote && (
                                <p className="text-xs text-[#5C6760]">
                                    {deliveryQuote.region} delivery estimate
                                </p>
                            )}
                            <div className="flex justify-between gap-3 border-t border-[#13231B]/10 pt-4">
                                <span className="font-semibold text-[#13231B]">Estimated total</span>
                                <span className="text-lg font-bold text-[#13231B]">
                                    {total === null ? "—" : formatNaira(total)}
                                </span>
                            </div>
                        </div>
                        <p className="mt-4 text-xs leading-relaxed text-[#5C6760]">
                            Delivery fees are temporary estimates. Final availability and charges must be confirmed before payment.
                        </p>
                        <button
                            type="submit"
                            disabled={!fulfillment || total === null}
                            className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#13231B] px-5 py-3.5 text-sm font-semibold text-white transition-[background-color,transform] duration-300 hover:bg-[#1E3A2C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Place order
                        </button>
                        <p className="mt-3 text-center text-xs text-[#5C6760]">
                            No account or payment is required now.
                        </p>
                    </aside>
                </form>
            </div>
        </section>
    );
}

export default CheckoutPage;
