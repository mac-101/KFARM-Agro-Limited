import { useCallback, useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    Copy,
    LoaderCircle,
    MapPin,
    Truck,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Button from "../components/button";
import ScrollReveal from "../components/ScrollReveal";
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

let paystackScriptPromise;

function loadPaystackScript() {
    if (window.PaystackPop) return Promise.resolve(window.PaystackPop);
    if (paystackScriptPromise) return paystackScriptPromise;

    paystackScriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://js.paystack.co/v2/inline.js";
        script.async = true;
        script.onload = () => {
            if (window.PaystackPop) {
                resolve(window.PaystackPop);
                return;
            }
            paystackScriptPromise = null;
            reject(new Error("Paystack checkout could not be loaded."));
        };
        script.onerror = () => {
            paystackScriptPromise = null;
            reject(new Error("Paystack checkout could not be loaded."));
        };
        document.head.appendChild(script);
    });

    return paystackScriptPromise;
}

async function requestApi(url, options) {
    const response = await fetch(url, options);
    let data;
    try {
        data = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(data?.error || "The request could not be completed.");
    }

    return data;
}

function CheckoutPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [requestedTracking] = useState(() => searchParams.get("tracking"));
    const [requestedPaymentReference] = useState(() =>
        searchParams.get("payment_reference")
    );
    const [initialCart] = useState(getSavedCart);
    const [cart] = useState(initialCart.items);
    const [cartError] = useState(initialCart.error);
    const [confirmation, setConfirmation] = useState(null);
    const [confirmationAnimation, setConfirmationAnimation] = useState("loading");
    const [confirmationLoading, setConfirmationLoading] = useState(
        Boolean(requestedTracking)
    );
    const [confirmationError, setConfirmationError] = useState("");
    const [formError, setFormError] = useState("");
    const [confirmationWarning, setConfirmationWarning] = useState("");
    const [copyStatus, setCopyStatus] = useState("");
    const [paymentState, setPaymentState] = useState({
        status: "idle",
        reference: "",
    });
    const [fulfillment, setFulfillment] = useState("");
    const [customer, setCustomer] = useState({
        fullName: "",
        email: "",
        phone: "",
        state: "",
        town: "",
        address: "",
        note: "",
    });

    useEffect(() => {
        if (!confirmation) return undefined;

        const successTimer = window.setTimeout(
            () => setConfirmationAnimation("success"),
            850
        );
        const detailsTimer = window.setTimeout(
            () => setConfirmationAnimation("complete"),
            1500
        );

        return () => {
            window.clearTimeout(successTimer);
            window.clearTimeout(detailsTimer);
        };
    }, [confirmation]);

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
    const verificationInProgress = useRef("");

    const verifyPayment = useCallback(async (reference) => {
        if (verificationInProgress.current === reference) return;
        verificationInProgress.current = reference;

        try {
            const result = await requestApi("/api/payments/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reference }),
            });
            const clearCartResult = persistCart([]);
            if (!clearCartResult.saved) {
                setConfirmationWarning(
                    "Your order is saved, but this browser could not clear the cart."
                );
            }

            setConfirmation(result.order);
            setPaymentState({ status: "complete", reference });
            setSearchParams(
                { tracking: result.order.trackingCode },
                { replace: true }
            );
        } catch (error) {
            setPaymentState({ status: "verification_failed", reference });
            setFormError(
                error instanceof Error
                    ? error.message
                    : "The payment could not be confirmed. Keep your reference and retry."
            );
        } finally {
            verificationInProgress.current = "";
        }
    }, [setSearchParams]);

    useEffect(() => {
        if (requestedPaymentReference || !requestedTracking) return undefined;

        let cancelled = false;
        requestApi(
            `/api/orders/track?code=${encodeURIComponent(requestedTracking)}`
        )
            .then((result) => {
                if (!cancelled) setConfirmation(result.order);
            })
            .catch((error) => {
                if (!cancelled) {
                    setConfirmationError(
                        error instanceof Error
                            ? error.message
                            : "The order could not be loaded. Please try again."
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setConfirmationLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [requestedPaymentReference, requestedTracking]);

    const handleSubmit = async (event) => {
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

        try {
            setPaymentState({ status: "initializing", reference: "" });
            const PaystackPop = await loadPaystackScript();
            const checkout = await requestApi("/api/payments/initialize", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    customer: {
                        fullName: customer.fullName,
                        email: customer.email,
                        phone: customer.phone,
                    },
                    fulfillment: {
                        method: fulfillment,
                        state: customer.state,
                        town: customer.town,
                        address: customer.address,
                    },
                    note: customer.note,
                    items: cart,
                }),
            });
            if (checkout.amountKobo !== Math.round(total * 100)) {
                throw new Error(
                    "The checkout total changed. Refresh the page and review your cart before paying."
                );
            }

            setPaymentState({
                status: "awaiting_payment",
                reference: checkout.reference,
            });
            new PaystackPop().resumeTransaction(checkout.accessCode, {
                onSuccess: () => {
                    setPaymentState({
                        status: "verifying",
                        reference: checkout.reference,
                    });
                    setFormError("");
                    setSearchParams(
                        { payment_reference: checkout.reference },
                        { replace: true }
                    );
                    void verifyPayment(checkout.reference);
                },
                onCancel: () => {
                    setPaymentState({ status: "idle", reference: "" });
                    setFormError("Payment was cancelled. No order was saved.");
                },
                onBankTransferConfirmationPending: () => {
                    setPaymentState({
                        status: "verifying",
                        reference: checkout.reference,
                    });
                    setFormError("");
                    setSearchParams(
                        { payment_reference: checkout.reference },
                        { replace: true }
                    );
                    void verifyPayment(checkout.reference);
                },
                onError: (error) => {
                    setPaymentState({ status: "idle", reference: "" });
                    setFormError(
                        error?.message || "Paystack checkout could not be opened. Please try again."
                    );
                },
            });
        } catch (error) {
            setPaymentState({ status: "idle", reference: "" });
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Checkout could not start. Please try again."
            );
        }
    };

    const copyTrackingCode = async () => {
        try {
            await navigator.clipboard.writeText(confirmation.trackingCode);
            setCopyStatus("Tracking code copied.");
        } catch {
            setCopyStatus("Copy is unavailable here. Select the code to copy it.");
        }
    };

    if (confirmation) {
        const fulfillmentMethod =
            confirmation.fulfillmentMethod ?? confirmation.fulfillment?.method;
        const deliveryFeeNgn =
            confirmation.deliveryFeeNgn ?? confirmation.deliveryFee;
        const totalNgn = confirmation.totalNgn ?? confirmation.total;

        if (confirmationAnimation !== "complete") {
            const isConfirmed = confirmationAnimation === "success";

            return (
                <section className="flex min-h-[60vh] items-center justify-center bg-[#FAFAF7] px-6 py-16">
                    <ScrollReveal
                        className="w-full max-w-md rounded-3xl border border-[#13231B]/10 bg-white px-6 py-12 text-center shadow-[0_8px_30px_rgba(19,35,27,0.06)]"
                        delay={40}
                        role="status"
                        aria-live="polite"
                        aria-atomic="true"
                    >
                        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#A6D83B]/15">
                            {isConfirmed ? (
                                <Check
                                    className="checkout-success-tick text-[#1B4332]"
                                    size={40}
                                    strokeWidth={3}
                                    aria-hidden="true"
                                />
                            ) : (
                                <LoaderCircle
                                    className="animate-spin text-[#1B4332]"
                                    size={38}
                                    strokeWidth={2.5}
                                    aria-hidden="true"
                                />
                            )}
                        </div>
                        <p className="mt-6 text-lg font-semibold text-[#13231B]">
                            {isConfirmed
                                ? "Payment confirmed"
                                : "Confirming your order"}
                        </p>
                        <p className="mt-2 text-sm text-[#5C6760]">
                            {isConfirmed
                                ? "Your tracking details are ready."
                                : "Just a moment while we prepare your tracking details."}
                        </p>
                    </ScrollReveal>
                </section>
            );
        }

        return (
            <section className="checkout-details-reveal min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
                <div className="mx-auto max-w-3xl px-6 md:px-10">
                    <div className="overflow-hidden rounded-3xl border border-[#13231B]/10 bg-white shadow-[0_12px_40px_rgba(19,35,27,0.1)]">
                        <ScrollReveal
                            as="header"
                            className="relative overflow-hidden bg-[#1B4332] px-6 py-9 text-white md:px-10 md:py-11"
                        >
                            <div
                                aria-hidden="true"
                                className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[32px] border-white/5"
                            />
                            <div className="relative">
                                <span className="inline-flex items-center gap-2 rounded-full bg-[#A6D83B] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[#13231B]">
                                    <CheckCircle2 size={16} aria-hidden="true" />
                                    Payment verified
                                </span>
                                <h1 className="mt-5 text-3xl font-bold md:text-4xl">
                                    Your order is confirmed.
                                </h1>
                                <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">
                                    Your payment was successful and your order has been saved. Keep your tracking code to check its progress.
                                </p>
                            </div>
                        </ScrollReveal>

                        <div className="p-5 md:p-10">
                            <ScrollReveal
                                className="rounded-2xl border border-[#A6D83B]/50 bg-[#A6D83B]/10 p-5 md:p-6"
                                delay={80}
                            >
                                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#1B4332]">
                                    Your tracking code
                                </p>
                                <p className="mt-2 select-all break-all text-2xl font-bold tracking-wide text-[#13231B] md:text-3xl">
                                    {confirmation.trackingCode}
                                </p>
                                <p className="mt-2 text-sm text-[#5C6760]">
                                    This is also your Paystack reference.
                                </p>
                                <button
                                    type="button"
                                    onClick={copyTrackingCode}
                                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#A6D83B] px-4 py-2.5 text-sm font-bold text-[#13231B] transition-colors hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
                                >
                                    {copyStatus === "Tracking code copied." ? (
                                        <Check size={16} />
                                    ) : (
                                        <Copy size={16} />
                                    )}
                                    {copyStatus === "Tracking code copied."
                                        ? "Copied"
                                        : "Copy tracking code"}
                                </button>
                                {copyStatus && (
                                    <p role="status" className="mt-2 text-xs font-medium text-[#1B4332]">
                                        {copyStatus}
                                    </p>
                                )}
                            </ScrollReveal>

                            <ScrollReveal
                                className="mt-6 rounded-2xl border border-[#13231B]/10 p-5 md:p-6"
                                delay={140}
                            >
                                <h2 className="font-semibold text-[#13231B]">Order summary</h2>
                                <ul className="mt-4 space-y-3">
                                    {(confirmation.items ?? []).map((item, index) => {
                                        const itemTotal =
                                            item.estimatedTotal ??
                                            (item.unitPriceNgn == null
                                                ? null
                                                : Number(item.unitPriceNgn) *
                                                Number(item.quantity));
                                        return (
                                            <ScrollReveal
                                                as="li"
                                                key={`${item.productId ?? item.fishType}-${item.form}-${index}`}
                                                delay={Math.min(index * 45, 225)}
                                                className="flex justify-between gap-3 text-sm"
                                            >
                                                <span className="text-[#5C6760]">
                                                    {item.productName ??
                                                        `${item.form} ${item.fishType}`}{" "}
                                                    · {item.quantity} {item.unit ?? "kg"}
                                                </span>
                                                <span className="shrink-0 font-medium text-[#13231B]">
                                                    {itemTotal == null
                                                        ? "Price pending"
                                                        : formatNaira(itemTotal)}
                                                </span>
                                            </ScrollReveal>
                                        );
                                    })}
                                </ul>
                                <div className="mt-5 space-y-3 border-t border-[#13231B]/10 pt-4 text-sm">
                                    <p className="flex justify-between gap-3">
                                        <span className="text-[#5C6760]">
                                            {fulfillmentMethod === "pickup"
                                                ? "Farm pickup"
                                                : `${confirmation.region ?? "Delivery"} delivery`}
                                        </span>
                                        <span className="font-medium text-[#13231B]">
                                            {deliveryFeeNgn === 0
                                                ? "Free"
                                                : formatNaira(deliveryFeeNgn)}
                                        </span>
                                    </p>
                                    <p className="flex justify-between gap-3 border-t border-[#13231B]/10 pt-3 font-bold text-[#13231B]">
                                        <span>Total paid</span>
                                        <span>
                                            {totalNgn == null ? "Price pending" : formatNaira(totalNgn)}
                                        </span>
                                    </p>
                                </div>
                            </ScrollReveal>
                            {confirmationWarning && (
                                <p role="alert" className="mt-4 text-sm text-amber-800">
                                    {confirmationWarning}
                                </p>
                            )}
                            <ScrollReveal
                                className="mt-7 flex flex-wrap items-center gap-3"
                                delay={220}
                            >
                                <Button
                                    text="Track this order"
                                    color="light"
                                    href={`/track-order/${encodeURIComponent(confirmation.trackingCode)}`}
                                />
                                <Button
                                    text="Continue shopping"
                                    color="dark"
                                    href="/varieties-wholesale"
                                />
                                <a
                                    href="/cart"
                                    className="px-2 py-3 text-sm font-semibold text-[#1B4332] underline decoration-[#A6D83B] decoration-2 underline-offset-4 transition-colors hover:text-[#13231B]"
                                >
                                    View cart
                                </a>
                            </ScrollReveal>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    if (requestedPaymentReference) {
        return (
            <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
                <ScrollReveal className="mx-auto max-w-3xl rounded-3xl border border-[#13231B]/10 bg-white p-6 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:p-10">
                    {confirmationLoading ? (
                        <p role="status" className="text-[#5C6760]">
                            Confirming your payment and saving your order…
                        </p>
                    ) : (
                        <>
                            <p role="alert" className="text-sm text-red-700">
                                {formError ||
                                    "Payment confirmation is still pending. Do not pay again; retry with this reference."}
                            </p>
                            <p className="mt-4 break-all font-bold text-[#13231B]">
                                {requestedPaymentReference}
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setPaymentState({
                                        status: "verifying",
                                        reference: requestedPaymentReference,
                                    });
                                    setFormError("");
                                    void verifyPayment(requestedPaymentReference);
                                }}
                                className="mt-5 rounded-full bg-[#13231B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E3A2C]"
                            >
                                Retry order confirmation
                            </button>
                        </>
                    )}
                </ScrollReveal>
            </section>
        );
    }

    if (requestedTracking) {
        return (
            <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
                <ScrollReveal className="mx-auto max-w-3xl rounded-3xl border border-[#13231B]/10 bg-white p-6 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:p-10">
                    {confirmationLoading ? (
                        <p role="status" className="text-[#5C6760]">
                            Loading order status…
                        </p>
                    ) : (
                        <p role="alert" className="text-sm text-red-700">
                            {confirmationError || "No order was found for that tracking code."}
                        </p>
                    )}
                    <a href="/varieties-wholesale" className="mt-5 inline-flex font-semibold text-[#1B4332]">
                        Continue shopping
                    </a>
                </ScrollReveal>
            </section>
        );
    }

    if (cartError || cart.length === 0) {
        return (
            <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
                <ScrollReveal className="mx-auto max-w-3xl px-6 md:px-10">
                    <p role={cartError ? "alert" : "status"} className="rounded-2xl bg-white p-6 text-[#5C6760]">
                        {cartError || "Your cart is empty. Add fish before checking out."}
                    </p>
                    <a href="/cart" className="mt-5 inline-flex font-semibold text-[#1B4332]">
                        Return to cart
                    </a>
                </ScrollReveal>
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

                <ScrollReveal className="mt-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6760]">
                        No account needed
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-[#13231B] md:text-4xl">
                        Checkout
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5C6760]">
                        Add your contact details and choose farm pickup or delivery. Paystack requires an email address; test payments use the displayed fish and delivery estimates.
                    </p>
                </ScrollReveal>


                <form
                    onSubmit={handleSubmit}
                    className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]"
                >
                    <div className="space-y-6">
                        <ScrollReveal
                            as="section"
                            delay={40}
                            className="rounded-3xl border border-[#13231B]/10 bg-white p-5 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:p-7"
                        >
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
                                    Email address
                                    <input
                                        required
                                        type="email"
                                        autoComplete="email"
                                        value={customer.email}
                                        onChange={(event) =>
                                            updateCustomer("email", event.target.value)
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
                        </ScrollReveal>

                        <ScrollReveal
                            as="section"
                            delay={100}
                            className="rounded-3xl border border-[#13231B]/10 bg-white p-5 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:p-7"
                        >
                            <h2 className="text-lg font-bold text-[#13231B]">
                                How would you like to receive your order?
                            </h2>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <label className={`cursor-pointer rounded-2xl border p-4 transition-colors ${fulfillment === "pickup"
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
                                <label className={`cursor-pointer rounded-2xl border p-4 transition-colors ${fulfillment === "delivery"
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
                        </ScrollReveal>
                    </div>

                    <ScrollReveal
                        as="aside"
                        delay={140}
                        className="rounded-3xl border border-[#13231B]/10 bg-white p-6 shadow-[0_8px_30px_rgba(19,35,27,0.06)]"
                    >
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
                            Paystack test mode charges this displayed estimate. Final fish prices and delivery rates must be confirmed before live payments are enabled.
                        </p>
                        {paymentState.status === "verification_failed" && (
                            <div role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">
                                <p>{formError}</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPaymentState({
                                            status: "verifying",
                                            reference: paymentState.reference,
                                        });
                                        setFormError("");
                                        void verifyPayment(paymentState.reference);
                                    }}
                                    className="mt-3 font-semibold underline"
                                >
                                    Retry order confirmation
                                </button>
                            </div>
                        )}
                        <button
                            type="submit"
                            disabled={
                                !fulfillment ||
                                total === null ||
                                ["initializing", "awaiting_payment", "verifying", "verification_failed"].includes(
                                    paymentState.status
                                )
                            }
                            className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#13231B] px-5 py-3.5 text-sm font-semibold text-white transition-[background-color,transform] duration-300 hover:bg-[#1E3A2C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {paymentState.status === "initializing"
                                ? "Preparing Paystack…"
                                : paymentState.status === "awaiting_payment"
                                    ? "Complete payment in Paystack…"
                                    : paymentState.status === "verifying"
                                        ? "Confirming payment…"
                                        : "Pay with Paystack (test)"}
                        </button>
                        {formError && (
                            <p role="alert" className="mt-6 text-sm text-red-700">
                                {formError}
                            </p>
                        )}
                    </ScrollReveal>
                </form>
            </div>
        </section>
    );
}

export default CheckoutPage;
