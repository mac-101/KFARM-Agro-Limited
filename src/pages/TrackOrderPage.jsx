import { useEffect, useState } from "react";
import {
    ArrowLeft,
    CheckCircle2,
    Fish,
    LoaderCircle,
    Mail,
    MapPin,
    PackageCheck,
    Search,
    ShieldCheck,
    Store,
    Truck,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import deliveryIllustration from "../assets/3707854.jpg";
import ScrollReveal from "../components/ScrollReveal";
import { ALL_PRODUCTS, formatNaira } from "../data/fishProducts";

const TRACKING_PATTERN = /^KF-[A-F0-9]{10}$/;
const ORDER_STAGES = [
    { status: "pending", label: "Order received" },
    { status: "confirmed", label: "Confirmed" },
    { status: "out_for_delivery", label: "Out for delivery" },
    { status: "delivered", label: "Delivered" },
];

async function fetchOrder(trackingCode) {
    const response = await fetch(
        `/api/orders/track?code=${encodeURIComponent(trackingCode)}`
    );
    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response. Please try again.");
    }

    if (!response.ok) {
        throw new Error(result?.error || "We could not find that order.");
    }
    return result.order;
}

function formatOrderDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    return new Intl.DateTimeFormat("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function TrackOrderPage() {
    const { code: routeCode } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const trackingCode = (
        routeCode ?? searchParams.get("code") ?? ""
    ).trim().toUpperCase();
    const [codeInput, setCodeInput] = useState("");
    const [inputError, setInputError] = useState("");
    const [lookup, setLookup] = useState({
        code: "",
        order: null,
        error: "",
    });
    const [locationEmail, setLocationEmail] = useState("");
    const [locationLookup, setLocationLookup] = useState({
        code: "",
        status: "idle",
        location: "",
        fulfillmentMethod: "",
        error: "",
    });

    useEffect(() => {
        if (!trackingCode) return undefined;

        let cancelled = false;
        fetchOrder(trackingCode)
            .then((order) => {
                if (!cancelled) setLookup({ code: trackingCode, order, error: "" });
            })
            .catch((error) => {
                if (!cancelled) {
                    setLookup({
                        code: trackingCode,
                        order: null,
                        error:
                            error instanceof Error
                                ? error.message
                                : "Order tracking is temporarily unavailable. Please try again.",
                    });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [trackingCode]);

    const handleSubmit = (event) => {
        event.preventDefault();
        const code = codeInput.trim().toUpperCase();
        if (!TRACKING_PATTERN.test(code)) {
            setInputError("Enter the KFARM tracking code in the format KF-XXXXXXXXXX.");
            return;
        }

        setInputError("");
        navigate(`/track-order/${encodeURIComponent(code)}`);
    };

    const handleLocationSubmit = async (event) => {
        event.preventDefault();
        const email = locationEmail.trim();
        setLocationLookup({
            code: trackingCode,
            status: "loading",
            location: "",
            fulfillmentMethod: "",
            error: "",
        });

        try {
            const response = await fetch("/api/orders/location", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ trackingCode, email }),
            });
            let result;
            try {
                result = await response.json();
            } catch {
                throw new Error("The server returned an invalid response. Please try again.");
            }

            if (!response.ok) {
                throw new Error(
                    result?.error || "We couldn’t verify the email for this order."
                );
            }

            setLocationLookup({
                code: trackingCode,
                status: "success",
                location: result.location ?? "",
                fulfillmentMethod: result.fulfillmentMethod ?? "",
                error: "",
            });
        } catch (error) {
            setLocationLookup({
                code: trackingCode,
                status: "error",
                location: "",
                fulfillmentMethod: "",
                error:
                    error instanceof Error
                        ? error.message
                        : "Delivery details are temporarily unavailable. Please try again.",
            });
        }
    };

    const isLoading = Boolean(trackingCode) && lookup.code !== trackingCode;
    const order = lookup.code === trackingCode ? lookup.order : null;
    const error = lookup.code === trackingCode ? lookup.error : "";
    const deliveryLocation =
        locationLookup.code === trackingCode
            ? locationLookup
            : {
                status: "idle",
                location: "",
                fulfillmentMethod: "",
                error: "",
            };

    if (!trackingCode) {
        return (
            <>
                <section className="relative flex h-[55vh] min-h-[380px] max-h-[560px] items-center overflow-hidden bg-[#13231B]">
                    <img
                        src={deliveryIllustration}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#13231B]/80 via-[#13231B]/50 to-[#13231B]/20" />
                    <ScrollReveal className="relative mx-auto w-full max-w-6xl px-6 md:px-10">
                        <p className=" text-white/85 text-sm font-semibold tracking-[0.15em] uppercase mb-4">
                            Track your order
                        </p>
                        <h1 className=" text-white text-[34px] leading-[1.14] sm:text-5xl md:text-[52px] font-bold max-w-xl">
                            Follow your order from our farm to your doorstep.
                        </h1>

                    </ScrollReveal>
                </section>

                <section className="bg-[#FAFAF7] px-6 py-12 md:px-10 md:py-16">
                    <div className="mx-auto max-w-3xl">
                        <ScrollReveal className="mb-6">
                            <h2 className="mt-2 text-2xl font-bold text-[#13231B] md:text-3xl">
                                Enter your tracking code
                            </h2>
                        </ScrollReveal>
                        <ScrollReveal
                            as="form"
                            onSubmit={handleSubmit}
                            className="rounded-2xl border border-[#13231B]/8 bg-white p-4 sm:p-5"
                        >
                            <label
                                htmlFor="tracking-code"
                                className="mb-2 block text-sm font-semibold text-[#13231B]"
                            >
                                Tracking code
                            </label>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <input
                                    id="tracking-code"
                                    type="text"
                                    autoComplete="off"
                                    spellCheck="false"
                                    placeholder="KF-XXXXXXXXXX"
                                    value={codeInput}
                                    onChange={(event) => {
                                        setCodeInput(event.target.value.toUpperCase());
                                        setInputError("");
                                    }}
                                    aria-describedby={inputError ? "tracking-error" : "tracking-hint"}
                                    aria-invalid={Boolean(inputError)}
                                    className="min-w-0 flex-1 rounded-xl border border-[#13231B]/15 bg-[#FAFAF7] px-4 py-3.5 font-semibold tracking-wide text-[#13231B] outline-none transition-shadow placeholder:font-normal placeholder:text-[#5C6760]/60 focus:border-[#1B4332] focus:ring-2 focus:ring-[#A6D83B]/50"
                                />
                                <button
                                    type="submit"
                                    className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[#13231B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A6D83B]"
                                >
                                    <Search size={17} aria-hidden="true" />
                                    Track order
                                </button>
                            </div>
                            <p id="tracking-hint" className="mt-2 text-xs text-[#5C6760]">
                                Your code starts with KF- and has 10 letters or numbers after it.
                            </p>
                            {inputError && (
                                <p
                                    id="tracking-error"
                                    role="alert"
                                    className="mt-3 text-sm font-medium text-red-700"
                                >
                                    {inputError}
                                </p>
                            )}
                        </ScrollReveal>
                        <ScrollReveal
                            delay={100}
                            className="mt-5 flex items-center gap-2 text-sm text-[#5C6760]"
                        >
                            <Mail size={15} className="text-[#1B4332]" aria-hidden="true" />
                            Forgot your code?{" "}
                            <Link
                                to="/track-order/recover"
                                className="font-semibold text-[#1B4332] underline decoration-[#A6D83B] decoration-2 underline-offset-4 hover:text-[#13231B]"
                            >
                                Find it by email
                            </Link>
                        </ScrollReveal>
                    </div>
                </section>
            </>
        );
    }

    const placedAt = order?.createdAt ? formatOrderDate(order.createdAt) : null;
    const currentStage = ORDER_STAGES.findIndex(
        (stage) => stage.status === order?.status
    );
    const isCancelled = order?.status === "cancelled";
    const statusLabel = isCancelled
        ? "Order cancelled"
        : ORDER_STAGES[currentStage]?.label ?? order?.status;
    const fulfillmentMethod =
        order?.fulfillmentMethod ?? order?.fulfillment?.method;
    const deliveryFee = order?.deliveryFeeNgn ?? order?.deliveryFee;
    const contactMessage = encodeURIComponent(
        `Hello KFARM, I have a question about order ${trackingCode}.`
    );

    return (
        <section className="min-h-[68vh] bg-[#FAFAF7] pb-10 md:pb-16">
            <div className="mx-auto max-w-[1232px] px-6 md:px-10">
                {isLoading && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="flex min-h-[46vh] w-full items-center justify-center py-10"
                    >
                        <ScrollReveal
                            className="w-full max-w-lg rounded-2xl border border-[#13231B]/8 bg-white px-6 py-10 text-center shadow-sm sm:px-10"
                            role="status"
                            aria-live="polite"
                        >
                            <div
                                aria-hidden="true"
                                className="relative mx-auto mb-6 h-16 w-full max-w-xs"
                            >
                                <div className="absolute bottom-1 left-0 right-0 h-px bg-[#1B4332]/20" />
                                <div className="tracking-truck-drive absolute bottom-0 left-0 flex h-12 w-12 items-center justify-center text-[#1B4332]">
                                    <Truck size={44} strokeWidth={1.8} />
                                    <span className="absolute left-1.5 top-1.5 rounded-full bg-[#A6D83B] p-0.5 text-[#13231B]">
                                        <Fish size={13} strokeWidth={2.2} />
                                    </span>
                                </div>
                            </div>
                            <p className="text-lg font-bold text-[#13231B]">
                                Finding your order
                            </p>
                            <p className="mt-2 text-sm text-[#5C6760]">
                                Checking the latest update for{" "}
                                <span className="font-semibold text-[#1B4332]">
                                    {trackingCode}
                                </span>
                                …
                            </p>
                        </ScrollReveal>
                    </div>
                )}

                {error && !isLoading && (
                    <ScrollReveal className="rounded-2xl border border-[#13231B]/8 bg-white px-6 py-10">
                        <h1 className="text-2xl font-bold text-[#13231B]">
                            We couldn’t find that order
                        </h1>
                        <p role="alert" className="mt-3 text-sm text-[#5C6760]">
                            {error}
                        </p>
                        <Link
                            to="/track-order"
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#13231B]"
                        >
                            <ArrowLeft size={16} aria-hidden="true" />
                            Check the code and try again
                        </Link>
                    </ScrollReveal>
                )}
            </div>

            {order && !isLoading && (
                <>
                    <header className="relative flex min-h-[440px] w-full items-center overflow-hidden bg-[#13231B] text-white md:min-h-[480px]">
                        <img
                            src={deliveryIllustration}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 h-full w-full object-cover object-center"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#13231B]/90 via-[#13231B]/65 to-[#13231B]/35" />
                        <ScrollReveal className="relative mx-auto w-full max-w-6xl px-6 py-12 md:px-10 md:py-16">
                            <Link
                                to="/track-order"
                                className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-white/85 transition-colors hover:text-white"
                            >
                                <ArrowLeft size={17} aria-hidden="true" />
                                Track another order
                            </Link>
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/80">
                                        Order status
                                    </p>
                                    <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
                                        {statusLabel}
                                    </h1>
                                </div>
                                <p className="text-sm text-white/85 sm:text-right">
                                    Tracking code:{" "}
                                    <span className="font-semibold text-white">
                                        {order.trackingCode}
                                    </span>
                                    {placedAt && (
                                        <span className="mt-1 block">Placed {placedAt}</span>
                                    )}
                                </p>
                            </div>

                            {!isCancelled && currentStage >= 0 && (
                                <div className="relative mt-8">
                                    <div
                                        aria-hidden="true"
                                        className="absolute left-[12.5%] right-[12.5%] top-[6px] h-1 rounded-full bg-white/35"
                                    >
                                        <div
                                            className="h-full rounded-full bg-[#A6D83B] transition-[width] duration-500"
                                            style={{
                                                width: `${(currentStage / (ORDER_STAGES.length - 1)) * 100}%`,
                                            }}
                                        />
                                    </div>
                                    <ol
                                        aria-label="Order progress"
                                        className="relative grid grid-cols-4"
                                    >
                                        {ORDER_STAGES.map((stage, index) => {
                                            const reached = currentStage >= index;
                                            const isCurrent = currentStage === index;
                                            return (
                                                <ScrollReveal
                                                    as="li"
                                                    key={stage.status}
                                                    delay={index * 65}
                                                    aria-current={isCurrent ? "step" : undefined}
                                                    className="flex flex-col items-center text-center"
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className={`h-4 w-4 rounded-full border-2 border-[#13231B]/70 ${reached
                                                                ? `bg-[#A6D83B] ${isCurrent ? "ring-4 ring-[#A6D83B]/35" : ""}`
                                                                : "bg-[#9BA49C]"
                                                            }`}
                                                    />
                                                    <span
                                                        className={`mt-3 text-[11px] leading-tight sm:text-sm ${reached
                                                                ? "font-semibold text-white"
                                                                : "text-white/65"
                                                            }`}
                                                    >
                                                        {stage.label}
                                                    </span>
                                                    {isCurrent && (
                                                        <span className="mt-1 text-[10px] font-bold uppercase tracking-wide text-[#A6D83B]">
                                                            You are here
                                                        </span>
                                                    )}
                                                </ScrollReveal>
                                            );
                                        })}
                                    </ol>
                                </div>
                            )}

                            {isCancelled && (
                                <p className="mt-5 rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-sm text-white/90">
                                    This order was cancelled. Contact KFARM if you need help.
                                </p>
                            )}
                        </ScrollReveal>
                    </header>

                    <div className="mx-auto mt-8 max-w-[1232px] px-6 md:px-10">
                        <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-3">
                            <div className="min-w-0 space-y-6 lg:col-span-2">
                                <ScrollReveal
                                    as="section"
                                    delay={30}
                                    aria-labelledby="delivery-heading"
                                    className="rounded-2xl border border-[#13231B]/8 bg-white p-5 sm:p-6"
                                >
                                    <h2
                                        id="delivery-heading"
                                        className="flex items-center gap-2 border-b border-[#13231B]/10 pb-3 text-xl font-bold text-[#13231B]"
                                    >
                                        <Truck size={20} className="text-[#1B4332]" aria-hidden="true" />
                                        Delivery information
                                    </h2>
                                    <div className="flex items-start gap-3 py-5">
                                        <span className="mt-0.5 text-[#1B4332]">
                                            {fulfillmentMethod === "pickup" ? (
                                                <Store size={20} aria-hidden="true" />
                                            ) : (
                                                <Truck size={20} aria-hidden="true" />
                                            )}
                                        </span>
                                        <div>
                                            <p className="font-semibold text-[#13231B]">
                                                {fulfillmentMethod === "pickup"
                                                    ? "Farm pickup"
                                                    : "Delivery"}
                                            </p>
                                            <p className="mt-1 text-sm text-[#5C6760]">
                                                {fulfillmentMethod === "pickup"
                                                    ? "Pickup arrangements will be confirmed by KFARM."
                                                    : "Delivery area details are available below."}
                                            </p>
                                        </div>
                                    </div>
                                    <details className="group rounded-xl bg-[#FAFAF7] p-4">
                                        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[#1B4332] hover:text-[#13231B]">
                                            <MapPin size={16} aria-hidden="true" />
                                            Verify & view delivery location
                                        </summary>
                                        {fulfillmentMethod === "pickup" ? (
                                            <div className="mt-4 rounded-xl bg-white p-4 text-sm">
                                                <p className="font-semibold text-[#13231B]">Farm pickup</p>
                                                <p className="mt-1 leading-relaxed text-[#5C6760]">
                                                    Contact KFARM to confirm pickup arrangements for this order.
                                                </p>
                                            </div>
                                        ) : deliveryLocation.status === "success" ? (
                                            <div
                                                role="status"
                                                className="tracking-location-reveal mt-4 rounded-xl border border-[#13231B]/8 bg-white p-4"
                                            >
                                                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#1B4332]">
                                                    <CheckCircle2 size={16} aria-hidden="true" />
                                                    Email matched
                                                </p>
                                                <p className="mt-3 flex items-start gap-2 text-sm font-semibold leading-relaxed text-[#13231B]">
                                                    <MapPin size={17} className="mt-0.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                                                    {deliveryLocation.location || "No delivery address is recorded for this order."}
                                                </p>
                                            </div>
                                        ) : (
                                            <form
                                                onSubmit={handleLocationSubmit}
                                                className="mt-4 space-y-3 rounded-xl border border-[#13231B]/8 bg-white p-4"
                                            >
                                                <p className="flex items-start gap-2 text-sm leading-relaxed text-[#5C6760]">
                                                    <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                                                    Enter the email used at checkout. We’ll match it to this order before showing the delivery address.
                                                </p>
                                                <label
                                                    htmlFor="delivery-email"
                                                    className="block text-xs font-semibold text-[#13231B]"
                                                >
                                                    Checkout email
                                                </label>
                                                <div className="flex flex-col gap-2 sm:flex-row">
                                                    <input
                                                        id="delivery-email"
                                                        type="email"
                                                        autoComplete="email"
                                                        required
                                                        value={locationEmail}
                                                        onChange={(event) => setLocationEmail(event.target.value)}
                                                        className="min-w-0 flex-1 rounded-lg border border-[#13231B]/15 bg-[#FAFAF7] px-3 py-2.5 text-sm text-[#13231B] outline-none focus:border-[#1B4332] focus:ring-2 focus:ring-[#A6D83B]/40"
                                                        placeholder="you@example.com"
                                                    />
                                                    <button
                                                        type="submit"
                                                        disabled={deliveryLocation.status === "loading"}
                                                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#13231B] disabled:cursor-wait disabled:opacity-70"
                                                    >
                                                        {deliveryLocation.status === "loading" ? (
                                                            <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" />
                                                        ) : (
                                                            <MapPin size={16} aria-hidden="true" />
                                                        )}
                                                        {deliveryLocation.status === "loading" ? "Checking…" : "Show location"}
                                                    </button>
                                                </div>
                                                {deliveryLocation.error && (
                                                    <p role="alert" className="text-sm font-medium text-red-700">
                                                        {deliveryLocation.error}
                                                    </p>
                                                )}
                                            </form>
                                        )}
                                    </details>
                                </ScrollReveal>

                                <ScrollReveal
                                    delay={100}
                                    className="rounded-2xl border border-[#13231B]/8 bg-[#F1F0EA] px-5 py-5"
                                >
                                    <p className="font-semibold text-[#13231B]">
                                        Need to change something?
                                    </p>
                                    <p className="mt-1 text-sm leading-relaxed text-[#5C6760]">
                                        Message KFARM about this order. Include your tracking code so we can help.
                                    </p>
                                    <a
                                        href={`https://wa.me/2349115380670?text=${contactMessage}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[#13231B]"
                                    >
                                        Contact KFARM
                                    </a>
                                </ScrollReveal>
                            </div>

                            <aside className="min-w-0 space-y-6 lg:col-span-1">
                                <ScrollReveal
                                    as="section"
                                    delay={70}
                                    aria-labelledby="tracked-items-heading"
                                    className="min-w-0 rounded-2xl border border-[#13231B]/8 bg-white p-5 sm:p-6"
                                >
                                    <ul
                                        aria-label="Order item images"
                                        className="flex w-full min-w-0 max-w-full gap-3 overflow-x-auto pb-1"
                                    >
                                        {(order.items ?? []).map((item, index) => {
                                            const product = ALL_PRODUCTS.find(
                                                (entry) =>
                                                    entry.id === `${item.form}-${item.fishType}`
                                            );
                                            return (
                                                <ScrollReveal
                                                    as="li"
                                                    key={`${item.fishType}-${item.form}-${index}`}
                                                    delay={index * 45}
                                                    className="flex w-48 shrink-0 items-center gap-3 rounded-xl border border-[#13231B]/8 bg-white p-3"
                                                >
                                                    {product ? (
                                                        <img
                                                            src={product.img}
                                                            alt=""
                                                            className="h-14 w-14 shrink-0 rounded-lg object-cover"
                                                        />
                                                    ) : (
                                                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#FAFAF7] text-[#1B4332]">
                                                            <PackageCheck size={22} aria-hidden="true" />
                                                        </span>
                                                    )}
                                                    <span className="line-clamp-2 text-sm font-semibold capitalize text-[#13231B]">
                                                        {product?.name ?? `${item.form} ${item.fishType}`}
                                                    </span>
                                                </ScrollReveal>
                                            );
                                        })}
                                    </ul>

                                    <div className="mb-3 flex items-end justify-between border-b border-[#13231B]/15 pb-3">
                                        <h2
                                            id="tracked-items-heading"
                                            className="text-lg font-bold text-[#13231B]"
                                        >
                                            What’s in your order
                                        </h2>
                                        <span className="text-xs font-semibold uppercase tracking-wide text-[#5C6760]">
                                            {order.items?.length ?? 0}{" "}
                                            {(order.items?.length ?? 0) === 1 ? "item" : "items"}
                                        </span>
                                    </div>
                                    <ul>
                                        {(order.items ?? []).map((item, index) => {
                                            const product = ALL_PRODUCTS.find(
                                                (entry) =>
                                                    entry.id === `${item.form}-${item.fishType}`
                                            );
                                            return (
                                                <ScrollReveal
                                                    as="li"
                                                    key={`${item.fishType}-${item.form}-${index}`}
                                                    delay={index * 45}
                                                    className="flex items-center justify-between gap-4 border-b border-[#13231B]/10 py-3"
                                                >
                                                    <div className="min-w-0">
                                                        <h3 className="font-semibold capitalize text-[#13231B]">
                                                            {product?.name ?? `${item.form} ${item.fishType}`}
                                                        </h3>
                                                        <p className="mt-1 text-sm capitalize text-[#5C6760]">
                                                            {item.quantity} {item.unit ?? "kg"}
                                                            {item.unitPriceNgn != null &&
                                                                ` · ${formatNaira(item.unitPriceNgn)} / kg`}
                                                        </p>
                                                    </div>
                                                    <p className="shrink-0 text-sm font-semibold text-[#13231B]">
                                                        {item.estimatedTotal == null
                                                            ? "Price pending"
                                                            : formatNaira(item.estimatedTotal)}
                                                    </p>
                                                </ScrollReveal>
                                            );
                                        })}
                                    </ul>

                                </ScrollReveal>
                                <ScrollReveal
                                    as="section"
                                    delay={140}
                                    aria-labelledby="payment-heading"
                                    className="rounded-2xl border border-[#13231B]/8 bg-white p-5 sm:p-6"
                                >
                                    <h2
                                        id="payment-heading"
                                        className="flex items-center gap-2 border-b border-[#13231B]/10 pb-3 text-xl font-bold text-[#13231B]"
                                    >
                                        <PackageCheck size={20} className="text-[#1B4332]" aria-hidden="true" />
                                        Payment summary
                                    </h2>
                                    <dl className="space-y-3 py-4 text-sm">
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[#5C6760]">Fish subtotal</dt>
                                            <dd className="font-medium text-[#13231B]">
                                                {order.subtotalNgn == null
                                                    ? "Price pending"
                                                    : formatNaira(order.subtotalNgn)}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[#5C6760]">Delivery</dt>
                                            <dd className="font-medium text-[#13231B]">
                                                {deliveryFee === 0
                                                    ? "Free"
                                                    : deliveryFee == null
                                                        ? "To be confirmed"
                                                        : formatNaira(deliveryFee)}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-4 border-t border-[#13231B]/10 bg-[#FAFAF7] px-3 py-3 text-base">
                                            <dt className="font-bold text-[#13231B]">Total</dt>
                                            <dd className="font-bold text-[#1B4332]">
                                                {order.totalNgn == null
                                                    ? "Price pending"
                                                    : formatNaira(order.totalNgn)}
                                            </dd>
                                        </div>
                                    </dl>
                                </ScrollReveal>
                            </aside>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}

export default TrackOrderPage;
