import React, { useEffect, useRef, useState } from "react";
import { Check, MapPin, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import heroImage from "../assets/IMG-20260928-WA0192(1).jpg";
import catfishImage from "../assets/IMG-20260928-WA0195.jpg";
import tilapiaImage from "../assets/IMG-20260928-WA0184.jpg";
import dryFishImage from "../assets/IMG-20260928-WA0193.jpg";
import pondImage from "../assets/IMG-20260928-WA0190.jpg";
import dryTilapiaImage from "../assets/IMG-20260928-WA0185.jpg";
import closingImage from "../assets/IMG-20260928-WA0186.jpg";
import Button from "../components/button";
import { useNavigate } from "react-router-dom";

/* ------------------------------------------------------------------ */
/*  KFARM AGRO LIMITED — Fish / Buy page, v2                           */
/*  Reworked to actually match Home's visual language instead of       */
/*  introducing its own: full-bleed photo Hero (same pattern as Home's */
/*  Hero), light card-based Varieties (same photo-top/white-content    */
/*  pattern as Home's Offerings), and a light, card-based Wholesale    */
/*  section instead of the old dark full-bleed banner. Dropped the     */
/*  standalone photo marquee — it read as a second, competing "wow"    */
/*  moment instead of reinforcing Home's look.                        */
/*                                                                      */
/*  Fresh/Dry toggle + hover-zoom on the variety cards kept, since      */
/*  those weren't flagged — only the hero and wholesale vibe were.     */
/*                                                                      */
/*  Same palette as Home: white / #13231B ink / #A6D83B lime,          */
/*  Plus Jakarta Sans throughout.                                      */
/* ------------------------------------------------------------------ */

const WHATSAPP_NUMBER = "2349115380670";
const WHATSAPP_LINK = (message) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

const IMG = {
    hero: heroImage,
    catfish: catfishImage,
    tilapia: tilapiaImage,
    dryFish: dryFishImage,
    dryTilapia: dryTilapiaImage,
    pond: pondImage,
    closing: closingImage,
};

const CART_STORAGE_KEY = "kfarm-fish-cart";

const PRODUCTS = {
    fresh: [
        {
            id: "fresh-catfish",
            name: "Fresh Catfish",
            img: IMG.catfish,
            copy: "Fresh catfish with a firm, meaty texture, available live or freshly dressed.",
            prices: { oneKg: 1500, fiveKg: 7000, tenKg: 13000 },
            details: [
                { label: "Category", value: "Fresh fish" },
                { label: "Preparation", value: "Live or freshly dressed" },
            ],
        },
        {
            id: "fresh-tilapia",
            name: "Fresh Tilapia",
            img: IMG.tilapia,
            copy: "Fresh tilapia with a mild flavor, suitable for a variety of home and commercial meals.",
            prices: { oneKg: 1700, fiveKg: 8000, tenKg: 15000 },
            details: [
                { label: "Category", value: "Fresh fish" },
                { label: "Flavor", value: "Mild and delicate" },
            ],
        },
    ],
    dry: [
        {
            id: "dry-catfish",
            name: "Dry Catfish",
            img: IMG.dryFish,
            copy: "Smoked and dried catfish, a convenient option for soups and stews.",
            prices: { oneKg: 4000, fiveKg: 19000, tenKg: 36000 },
            details: [
                { label: "Category", value: "Smoked and dried fish" },
                { label: "Preparation", value: "Smoked" },
            ],
        },
        {
            id: "dry-tilapia",
            name: "Dry Tilapia",
            img: IMG.dryTilapia,
            copy: "Smoked and dried tilapia, ready to add to soups and stews.",
            prices: { oneKg: 3500, fiveKg: 16500, tenKg: 31000 },
            details: [
                { label: "Category", value: "Smoked and dried fish" },
                { label: "Preparation", value: "Smoked" },
            ],
        },
    ],
};

const ALL_PRODUCTS = Object.values(PRODUCTS).flat();
const PRICE_TIERS = [
    { key: "oneKg", quantity: 1, label: "1 kg" },
    { key: "fiveKg", quantity: 5, label: "5 kg" },
    { key: "tenKg", quantity: 10, label: "10 kg" },
];

const formatNaira = (price) =>
    new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
    }).format(price);

const getEstimatedPrice = (product, quantity) => {
    const pricePerKg =
        quantity >= 10
            ? product.prices.tenKg / 10
            : quantity >= 5
                ? product.prices.fiveKg / 5
                : product.prices.oneKg;

    return Math.round(pricePerKg * quantity);
};

const getActivePriceTier = (quantity) =>
    quantity >= 10 ? 10 : quantity >= 5 ? 5 : 1;

function getSavedCart() {
    try {
        const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
        if (!savedCart) return { items: [], error: "" };

        const parsedCart = JSON.parse(savedCart);
        if (
            !Array.isArray(parsedCart) ||
            !parsedCart.every(
                (item) =>
                    ALL_PRODUCTS.some((product) => product.id === item?.productId) &&
                    Number.isFinite(item?.quantity) &&
                    item.quantity >= 0.1
            )
        ) {
            return {
                items: [],
                error: "Saved cart data is invalid. Remove the old cart data to start a new cart.",
            };
        }

        return { items: parsedCart, error: "" };
    } catch (error) {
        return {
            items: [],
            error:
                error instanceof SyntaxError
                    ? "Saved cart data could not be read because it is invalid."
                    : "The cart could not be loaded from this browser.",
        };
    }
}

/* ---------------------------- scroll reveal --------------------------- */
function useReveal() {
    const ref = useRef(null);
    const [shown, setShown] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const obs = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShown(true);
                    obs.disconnect();
                }
            },
            { threshold: 0.18 }
        );
        obs.observe(el);
        return () => obs.disconnect();
    }, []);
    return [ref, shown];
}

function Reveal({ children, delay = 0, className = "" }) {
    const [ref, shown] = useReveal();
    return (
        <div
            ref={ref}
            className={className}
            style={{
                transition: `opacity 700ms cubic-bezier(.2,.7,.2,1) ${delay}ms, transform 700ms cubic-bezier(.2,.7,.2,1) ${delay}ms`,
                opacity: shown ? 1 : 0,
                transform: shown ? "translateY(0)" : "translateY(24px)",
            }}
        >
            {children}
        </div>
    );
}

/* --------------------------- 1. Hero — same pattern as Home's Hero --------------------------- */
function Hero() {
    const [ref, shown] = useReveal();
    const base = "transition-all duration-[900ms]";
    return (
        <section className="relative h-[60vh] min-h-[420px] overflow-hidden">
            <img src={IMG.hero} alt="Fresh catfish gathered after harvest at KFARM Agro Limited" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#13231B]/80 via-[#13231B]/35 to-transparent" />

            <div ref={ref} className="relative h-full max-w-6xl mx-auto px-6 md:px-10 flex flex-col justify-center">
                <p
                    className={`${base} text-white/85 text-sm font-semibold tracking-[0.15em] uppercase mb-4`}
                    style={{ opacity: shown ? 1 : 0, transform: shown ? "translateY(0)" : "translateY(14px)" }}
                >
                    Our Fish
                </p>
                <h1
                    className={`${base} text-white text-[32px] leading-[1.14] sm:text-4xl md:text-5xl font-bold max-w-xl`}
                    style={{ opacity: shown ? 1 : 0, transform: shown ? "translateY(0)" : "translateY(22px)", transitionDelay: "100ms" }}
                >
                    <a href="#fresh" style={{
                        textDecoration: "underline",
                        color: "#A6D83B"
                    }}>Fresh</a> or <a href="#dry" style={{
                        textDecoration: "underline",
                        color: "#A6D83B"
                    }}>dried</a>. Catfish and tilapia. Order directly, no middleman.
                </h1>
            
            </div>
        </section>
    );
}

function Navbtn() {
    const [tab, setTab] = useState("fresh");

    return (
        <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div className="inline-flex bg-white border border-[#13231B]/10 rounded-full p-1 w-fit">
                    {["fresh", "dry"].map((t) => (
                        <a
                            href={`#${t}`}
                            key={t}
                            onClick={() => setTab(t)}
                            className="relative px-6 py-2.5 text-sm font-semibold rounded-full transition-colors duration-300"
                            style={{ color: tab === t ? "#13231B" : "#5C6760" }}
                        >
                            {tab === t && <span className="absolute inset-0 rounded-full bg-[#A6D83B]" />}
                            <span className="relative capitalize">{t}</span>
                        </a>
                    ))}
                </div>
            </div>
        </Reveal>
    )
}

function AddToCartButton({ product, quantity, estimatedPrice, onAdd }) {
    const textRef = useRef(null);
    const feedbackTimer = useRef(null);
    const [hover, setHover] = useState(false);
    const [textWidth, setTextWidth] = useState(0);
    const [added, setAdded] = useState(false);
    const [feedbackKey, setFeedbackKey] = useState(0);
    const label = added ? "Added!" : `Add ${quantity} kg`;
    const GAP = 12;
    const BADGE = 24;

    useEffect(() => {
        if (textRef.current) setTextWidth(textRef.current.offsetWidth);
    }, [label]);

    useEffect(
        () => () => window.clearTimeout(feedbackTimer.current),
        []
    );

    const handleAdd = () => {
        if (!onAdd()) return;

        window.clearTimeout(feedbackTimer.current);
        setAdded(true);
        setFeedbackKey((key) => key + 1);
        feedbackTimer.current = window.setTimeout(() => setAdded(false), 1400);
    };

    return (
        <button
            type="button"
            onClick={handleAdd}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            aria-label={`Add ${quantity} kg of ${product.name} to cart for an estimated ${formatNaira(estimatedPrice)}`}
            className={`inline-flex min-h-10 min-w-0 flex-1 flex-col items-center justify-center rounded-full px-2 py-1 text-center text-white transition-[background-color,transform] duration-300 active:scale-95 motion-reduce:transition-none ${
                added
                    ? "bg-white/10"
                    : "hover:bg-white/5"
            }`}
        >
            <span className="inline-flex items-center gap-2 text-[13px] font-bold">
                <span
                    key={feedbackKey}
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#A6D83B] text-[#13231B] transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none ${
                        added
                            ? "animate-[cart-added-pop_550ms_cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:animate-none"
                            : ""
                    }`}
                    style={{
                        transform: hover && !added
                            ? `translateX(${textWidth + GAP}px)`
                            : "translateX(0)",
                    }}
                >
                    {added ? <Check size={14} strokeWidth={3} /> : <ShoppingCart size={14} />}
                </span>
                <span
                    ref={textRef}
                    className="whitespace-nowrap transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
                    style={{
                        transform: hover && !added
                            ? `translateX(-${BADGE + GAP}px)`
                            : "translateX(0)",
                    }}
                >
                    {label}
                </span>
            <span className={`text-[13px] font-semibold ${added ? "text-[#A6D83B]" : "text-white/80"}`}>
                {formatNaira(estimatedPrice)}
            </span>
            </span>
        </button>
    );
}

/* --------------------------- 2. Varieties — same card pattern as Home's Offerings --------------------------- */
function Varieties() {
    const [initialCart] = useState(getSavedCart);
    const [cart, setCart] = useState(initialCart.items);
    const [cartError, setCartError] = useState(initialCart.error);
    const [cartNotice, setCartNotice] = useState("");
    const [cartOpen, setCartOpen] = useState(false);
    const [quantities, setQuantities] = useState({});

    const saveCart = (nextCart, notice) => {
        try {
            window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart));
            setCart(nextCart);
            setCartError("");
            setCartNotice(notice);
            return true;
        } catch {
            setCartError("Your cart could not be saved in this browser.");
            setCartNotice("");
            return false;
        }
    };

    const addToCart = (product) => {
        const quantity = quantities[product.id] ?? 1;
        if (!Number.isInteger(quantity) || quantity < 1) {
            setCartError("Choose a quantity of at least one whole kilogram.");
            setCartNotice("");
            return false;
        }

        const existingItem = cart.find((item) => item.productId === product.id);
        const nextCart = existingItem
            ? cart.map((item) =>
                item.productId === product.id
                    ? {
                        ...item,
                        quantity: Number(
                            (item.quantity + quantity).toFixed(2)
                        ),
                    }
                    : item
            )
            : [...cart, { productId: product.id, quantity }];

        return saveCart(nextCart, `${quantity} kg of ${product.name} added to your cart.`);
    };

    const updateCartQuantity = (productId, quantity) => {
        if (!Number.isFinite(quantity) || quantity <= 0) {
            setCartError("Cart quantity must be greater than zero kilograms.");
            setCartNotice("");
            return;
        }

        saveCart(
            cart.map((item) =>
                item.productId === productId ? { ...item, quantity } : item
            ),
            "Cart quantity updated."
        );
    };

    const adjustCartQuantity = (productId, adjustment) => {
        const item = cart.find((entry) => entry.productId === productId);
        if (!item) return;

        const quantity = Math.max(
            1,
            Number((item.quantity + adjustment).toFixed(1))
        );
        updateCartQuantity(productId, quantity);
    };

    const adjustProductQuantity = (productId, adjustment) => {
        setQuantities((current) => ({
            ...current,
            [productId]: Math.max(1, (current[productId] ?? 1) + adjustment),
        }));
    };

    const selectPriceTier = (productId, quantity) => {
        setQuantities((current) => ({ ...current, [productId]: quantity }));
    };

    const removeFromCart = (productId) => {
        saveCart(
            cart.filter((item) => item.productId !== productId),
            "Item removed from your cart."
        );
    };

    const renderProducts = (products) => (
        <div className="grid sm:grid-cols-2 gap-6 mt-5">
            {products.map((product) => {
                const quantity = quantities[product.id] ?? 1;
                const activeTier = getActivePriceTier(quantity);

                return (
                <article key={product.id} className="group">
                    <div className="rounded-2xl overflow-hidden h-64 md:h-72">
                        <img
                            src={product.img}
                            alt={`${product.name} supplied by KFARM Agro Limited`}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                    </div>
                    <div className="relative bg-white rounded-2xl -mt-8 mx-4 p-6 shadow-[0_8px_30px_rgba(19,35,27,0.08)]">
                        <h3 className="text-[#13231B] text-xl font-bold">{product.name}</h3>
                        <p className="text-[#5C6760] text-sm mt-2 leading-relaxed">{product.copy}</p>
                        <div className="mt-5">
                            <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6760]">
                                pack prices
                            </h4>
                            <div className="mt-2 grid grid-cols-3 gap-2">
                                {PRICE_TIERS.map((tier) => (
                                    <button
                                        key={tier.key}
                                        type="button"
                                        aria-pressed={activeTier === tier.quantity}
                                        onClick={() =>
                                            selectPriceTier(product.id, tier.quantity)
                                        }
                                        className={`rounded-xl border px-2 py-3 text-center transition-colors ${
                                            activeTier === tier.quantity
                                                ? "border-0 bg-[#A6D83B]"
                                                : "border-[#13231B]/8 bg-[#FAFAF7] hover:border-[#13231B]/30"
                                        }`}
                                    >
                                        <span className="block text-xs font-medium text-[#5C6760]">
                                            {tier.label}
                                        </span>
                                        <span className="mt-1 block text-sm font-bold text-[#13231B] sm:text-base">
                                            {formatNaira(product.prices[tier.key])}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="mx-auto mt-5 flex justify-between w-full items-center gap-1 rounded-full bg-[#1E3A2C] p-1">
                            <button
                                type="button"
                                onClick={() => adjustProductQuantity(product.id, -1)}
                                disabled={quantity <= 1}
                                aria-label={`Decrease ${product.name} by 1 kg`}
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#13231B] transition-colors hover:bg-[#FAFAF7] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Minus size={17} />
                            </button>
                            <AddToCartButton
                                product={product}
                                quantity={quantity}
                                estimatedPrice={getEstimatedPrice(product, quantity)}
                                onAdd={() => addToCart(product)}
                            />
                            <button
                                type="button"
                                onClick={() => adjustProductQuantity(product.id, 1)}
                                aria-label={`Increase ${product.name} by 1 kg`}
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#13231B] transition-colors hover:bg-[#FAFAF7]"
                            >
                                <Plus size={17} />
                            </button>
                        </div>
                    </div>
                </article>
                );
            })}
        </div>
    );

    return (
        <section id="varieties" className="py-24 md:py-28 bg-[#FAFAF7]">
            <div className="max-w-6xl mx-auto px-6 md:px-10">
                <Reveal>
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                        <h2 className="text-[#13231B] text-3xl md:text-4xl font-bold">Pick what you need.</h2>
                        <button
                            type="button"
                            onClick={() => setCartOpen((open) => !open)}
                            aria-expanded={cartOpen}
                            aria-controls="fish-cart"
                            className="inline-flex w-fit items-center gap-2 rounded-full border border-[#13231B]/10 bg-white px-5 py-3 text-sm font-semibold text-[#13231B] transition-colors hover:border-[#13231B]/30"
                        >
                            <ShoppingCart size={18} />
                            Cart ({cart.length})
                        </button>
                    </div>
                </Reveal>

                {cartOpen && (
                    <section
                        id="fish-cart"
                        aria-label="Shopping cart"
                        className="mt-6 rounded-2xl border border-[#13231B]/10 bg-white p-5 md:p-7"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-lg font-semibold text-[#13231B]">Your cart</h3>
                            <p className="text-sm text-[#5C6760]">
                                Checkout will be added later. Cart quantities are saved in this browser; estimates are shown on each product.
                            </p>
                        </div>
                        {cart.length === 0 ? (
                            <p className="mt-4 text-sm text-[#5C6760]">Your cart is empty. Add fish to get started.</p>
                        ) : (
                            <ul className="mt-4 divide-y divide-[#13231B]/10">
                                {cart.map((item) => {
                                    const product = ALL_PRODUCTS.find(
                                        (entry) => entry.id === item.productId
                                    );
                                    if (!product) return null;

                                    return (
                                        <li
                                            key={item.productId}
                                            className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium text-[#13231B]">{product.name}</p>
                                                <p className="text-xs text-[#7A817B]">
                                                    Estimated {formatNaira(getEstimatedPrice(product, item.quantity))}
                                                </p>
                                            </div>
                                            <label className="flex items-center gap-2 text-sm text-[#5C6760]">
                                                <span className="sr-only">{product.name} quantity in kilograms</span>
                                                <button
                                                    type="button"
                                                    onClick={() => adjustCartQuantity(item.productId, -1)}
                                                    disabled={item.quantity <= 1}
                                                    aria-label={`Decrease ${product.name} by 1 kg`}
                                                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#13231B]/15 text-[#13231B] transition-colors hover:bg-[#FAFAF7] disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <Minus size={15} />
                                                </button>
                                                <span className="min-w-14 text-center text-[#13231B]">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => adjustCartQuantity(item.productId, 1)}
                                                    aria-label={`Increase ${product.name} by 1 kg`}
                                                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#13231B]/15 text-[#13231B] transition-colors hover:bg-[#FAFAF7]"
                                                >
                                                    <Plus size={15} />
                                                </button>
                                                kg
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => removeFromCart(item.productId)}
                                                aria-label={`Remove ${product.name} from cart`}
                                                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5C6760] transition-colors hover:bg-[#FAFAF7] hover:text-[#13231B]"
                                            >
                                                <Trash2 size={17} />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {cart.length > 0 && (
                            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#13231B]/10 pt-4">
                                <span className="font-semibold text-[#13231B]">Estimated cart total</span>
                                <span className="text-lg font-bold text-[#13231B]">
                                    {formatNaira(
                                        cart.reduce((total, item) => {
                                            const product = ALL_PRODUCTS.find(
                                                (entry) => entry.id === item.productId
                                            );
                                            return product
                                                ? total + getEstimatedPrice(product, item.quantity)
                                                : total;
                                        }, 0)
                                    )}
                                </span>
                            </div>
                        )}
                    </section>
                )}

                {(cartError || cartNotice) && (
                    <p
                        role={cartError ? "alert" : "status"}
                        className={`mt-4 text-sm ${cartError ? "text-red-700" : "text-[#5C6760]"}`}
                    >
                        {cartError || cartNotice}
                    </p>
                )}

                <div className="mt-12 flex w-fit rounded-full border border-[#13231B]/10 bg-[#A6D83B] px-6 py-2.5">
                    <span className="capitalize">Fresh</span>
                </div>
                <section id="fresh" aria-label="Fresh fish">
                    {renderProducts(PRODUCTS.fresh)}
                </section>

                <div className="mt-12 flex w-fit rounded-full border border-[#13231B]/10 bg-[#A6D83B] px-6 py-2.5">
                    <span className="capitalize">Dry</span>
                </div>
                <section id="dry" aria-label="Smoked and dried fish">
                    {renderProducts(PRODUCTS.dry)}
                </section>
            </div>
        </section>
    );
}

/* --------------------------- 3. Wholesale — light, card-based, matching Home's About/BrandStory --------------------------- */
function BulkSupply() {
    const wholesaleTags = ["For restaurants", "For retailers", "For hotels & caterers"];
    return (
        <section id="wholesale" className="py-24 md:py-28 bg-white">
            <div className="max-w-6xl mx-auto px-6 md:px-10">
                <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
                    <Reveal>
                        <div className="rounded-2xl overflow-hidden h-72 md:h-96">
                            <img src={IMG.pond} alt="Live catfish swimming together at KFARM" loading="lazy" className="w-full h-full object-cover" />
                        </div>
                    </Reveal>
                    <Reveal delay={100}>
                        <p className="text-[#5C6760] text-sm font-semibold tracking-[0.15em] uppercase mb-3">Wholesale</p>
                        <h2 className="text-[#13231B] text-3xl md:text-4xl font-bold leading-tight">
                            Need fish in larger quantity?
                        </h2>
                        <p className="text-[#5C6760] mt-5 leading-relaxed max-w-md">
                            Whether you're running a restaurant, managing a retail
                            shop, or catering events, we supply fresh stock on a
                            reliable schedule tailored to your volume.
                        </p>
                        <div className="flex flex-wrap gap-2.5 mt-6">
                            {wholesaleTags.map((t) => (
                                <span key={t} className="rounded-full border border-[#13231B]/15 text-[#13231B]/75 px-4 py-1.5 text-xs font-medium">
                                    {t}
                                </span>
                            ))}
                        </div>
                        <Button
                            text="Talk to us about wholesale"
                            color="dark"
                            href={WHATSAPP_LINK("I'd like to talk about a wholesale order.")}
                            className="mt-8"
                        />
                    </Reveal>
                </div>

                {/* partner/commission — same bordered-card treatment as Home's About points row */}
                <Reveal delay={180}>
                    <div className="rounded-2xl bg-[#FAFAF7] border border-[#13231B]/8 p-7 md:p-10 mt-14 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                        <div>
                            <h3 className="text-[#13231B] text-xl font-semibold">Bring us buyers, earn commission.</h3>
                            <p className="text-[#5C6760] text-sm mt-2 leading-relaxed max-w-md">
                                Know a restaurant, hotel, or bulk buyer? Connect them
                                to KFARM and earn commission on what they order.
                            </p>
                        </div>
                        <Button
                            text="Become a partner"
                            color="dark"
                            href={WHATSAPP_LINK("Hello, I'd like to become a partner and refer a buyer.")}
                            className="w-fit shrink-0"
                        />
                    </div>
                </Reveal>
            </div>
        </section>
    );
}

/* --------------------------- 4. How ordering works — bordered icon-cards like Home's About --------------------------- */
function HowItWorks() {
    const steps = [
        { title: "Message us", copy: "Tell us what fish, fresh or dry, and how much." },
        { title: "We confirm", copy: "We confirm price and the earliest we can supply it." },
        { title: "You receive it", copy: "Pick up at Market Square, or ask about delivery." },
    ];
    return (
        <section className="py-24 md:py-28 bg-[#FAFAF7]">
            <div className="max-w-6xl mx-auto px-6 md:px-10">
                <Reveal>
                    <h2 className="text-[#13231B] text-3xl md:text-4xl font-bold">How ordering works.</h2>
                </Reveal>
                <div className="grid sm:grid-cols-3 gap-5 mt-12">
                    {steps.map((s, i) => (
                        <Reveal key={s.title} delay={i * 90}>
                            <div className="rounded-2xl bg-white border border-[#13231B]/8 p-7">
                                <div className="w-11 h-11 rounded-full bg-[#A6D83B]/20 flex items-center justify-center">
                                    <span className="text-[#13231B] text-sm font-bold">{i + 1}</span>
                                </div>
                                <h3 className="text-[#13231B] text-base font-semibold mt-5 mb-1.5">{s.title}</h3>
                                <p className="text-[#5C6760] text-sm leading-relaxed">{s.copy}</p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* --------------------------- 5. Pickup / Location --------------------------- */
function Location() {
    return (
        <section className="py-24 md:py-28 bg-white">
            <div className="max-w-6xl mx-auto px-6 md:px-10 grid md:grid-cols-2 gap-12 items-center">
                <Reveal>
                    <p className="text-[#5C6760] text-sm font-semibold tracking-[0.15em] uppercase mb-3">Where to find us</p>
                    <h2 className="text-[#13231B] text-3xl md:text-4xl font-bold">Pickup at Market Square.</h2>
                    <div className="flex items-start gap-3 mt-6 text-[#5C6760]">
                        <MapPin size={20} className="text-[#13231B] mt-0.5 shrink-0" strokeWidth={1.8} />
                        <p className="leading-relaxed">
                            Marketsquare, Ezendioma, Asa Ukwa West LGA, Abia State.
                            <br />
                            Ask us on WhatsApp about delivery to your location.
                        </p>
                    </div>
                </Reveal>
                <Reveal delay={120}>
                    <div className="rounded-2xl overflow-hidden h-64 md:h-80">
                        <iframe
                            title="KFARM location map"
                            className="w-full h-full border-0"
                            loading="lazy"
                            src="https://www.google.com/maps?q=Market+Square+Ezendioma+Asa+Ukwa+West+Abia+State&output=embed"
                        />
                    </div>
                </Reveal>
            </div>
        </section>
    );
}

/* --------------------------- 6. Final CTA — same pattern as Home's FinalCTA --------------------------- */
function FinalCTA() {
    return (
        <section className="relative h-[380px] md:h-[440px] overflow-hidden">
            <img src={IMG.closing} alt="Fresh fish available to order from KFARM Agro Limited" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-[#13231B]/70" />
            <div className="relative h-full max-w-2xl mx-auto px-6 md:px-10 flex flex-col items-center justify-center text-center">
                <Reveal>
                    <h2 className="text-white text-3xl md:text-4xl font-bold leading-tight">Ready to order?</h2>
                    <Button
                        text="Order on WhatsApp"
                        color="light"
                        href={WHATSAPP_LINK("Hi, I'd like to place an order.")}
                        className="mt-7"
                    />
                </Reveal>
            </div>
        </section>
    );
}

/* ----------------------------------- Page ------------------------------------ */
export default function WholesalePage() {
    return (
        <div className="bg-white min-h-screen">
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
                * { font-family: 'Plus Jakarta Sans', sans-serif; }
            `}</style>
            <Hero />
            <Varieties />
            <BulkSupply />
            <HowItWorks />
            <Location />
            <FinalCTA />
        </div>
    );
}