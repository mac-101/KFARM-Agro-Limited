import { useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import {
    ALL_PRODUCTS,
    formatNaira,
    getEstimatedPrice,
} from "../data/fishProducts";
import Button from "../components/button";
import ScrollReveal from "../components/ScrollReveal";
import { getSavedCart, saveCart as persistCart } from "../utils/fishCart";

function CartPage() {
    const [initialCart] = useState(getSavedCart);
    const [cart, setCart] = useState(initialCart.items);
    const [cartError, setCartError] = useState(initialCart.error);
    const [cartNotice, setCartNotice] = useState("");

    const updateCart = (nextCart, notice) => {
        const result = persistCart(nextCart);
        if (!result.saved) {
            setCartError(result.error);
            setCartNotice("");
            return;
        }

        setCart(nextCart);
        setCartError("");
        setCartNotice(notice);
    };

    const adjustQuantity = (productId, adjustment) => {
        const item = cart.find((entry) => entry.productId === productId);
        if (!item) return;

        const quantity = Math.max(1, Number((item.quantity + adjustment).toFixed(1)));
        updateCart(
            cart.map((entry) =>
                entry.productId === productId ? { ...entry, quantity } : entry
            ),
            "Cart quantity updated."
        );
    };

    const removeItem = (productId) => {
        const product = ALL_PRODUCTS.find((entry) => entry.id === productId);
        updateCart(
            cart.filter((item) => item.productId !== productId),
            `${product?.name ?? "Item"} removed from your cart.`
        );
    };

    const total = cart.reduce((sum, item) => {
        const product = ALL_PRODUCTS.find((entry) => entry.id === item.productId);
        return product ? sum + getEstimatedPrice(product, item.quantity) : sum;
    }, 0);

    return (
        <section className="min-h-[60vh] bg-[#FAFAF7] py-16 md:py-24">
            <div className="mx-auto max-w-5xl px-6 md:px-10">
                <a
                    href="/varieties-wholesale"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] transition-colors hover:text-[#A6D83B]"
                >
                    <ArrowLeft size={17} />
                    Continue shopping
                </a>

                <ScrollReveal className="mt-8 flex items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6760]">
                            KFARM Agro
                        </p>
                        <h1 className="mt-2 text-3xl font-bold text-[#13231B] md:text-4xl">
                            Your cart
                        </h1>
                    </div>
                    <ShoppingCart className="mb-1 text-[#1B4332]" size={28} />
                </ScrollReveal>

                {cartError && (
                    <p role="alert" className="mt-5 text-sm text-red-700">
                        {cartError}
                    </p>
                )}
                {cartNotice && (
                    <p role="status" className="mt-5 text-sm text-[#5C6760]">
                        {cartNotice}
                    </p>
                )}

                {cart.length === 0 ? (
                    <ScrollReveal className="mt-8 rounded-3xl border border-[#13231B]/10 bg-white px-6 py-12 text-center shadow-[0_8px_30px_rgba(19,35,27,0.06)]">
                        <h2 className="text-xl font-bold text-[#13231B]">
                            Your cart is empty
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#5C6760]">
                            Choose fresh or smoked fish and add it to your cart to see your estimated total here.
                        </p>
                        <a
                            href="/varieties-wholesale"
                            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#13231B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E3A2C]"
                        >
                            Browse fish
                        </a>
                    </ScrollReveal>
                ) : (
                    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
                        <ul className="divide-y divide-[#13231B]/10 rounded-3xl border border-[#13231B]/10 bg-white px-5 shadow-[0_8px_30px_rgba(19,35,27,0.06)] md:px-7">
                            {cart.map((item, index) => {
                                const product = ALL_PRODUCTS.find(
                                    (entry) => entry.id === item.productId
                                );
                                if (!product) return null;

                                return (
                                    <ScrollReveal
                                        as="li"
                                        key={item.productId}
                                        delay={Math.min(index * 55, 275)}
                                        className="flex flex-wrap items-center gap-4 py-5 first:pt-6 last:pb-6"
                                    >
                                        <img
                                            src={product.img}
                                            alt=""
                                            className="h-16 w-16 shrink-0 rounded-xl object-cover"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <h2 className="font-semibold text-[#13231B]">
                                                {product.name}
                                            </h2>
                                            <p className="mt-1 text-sm text-[#5C6760]">
                                                {item.quantity} kg · estimated{" "}
                                                {formatNaira(getEstimatedPrice(product, item.quantity))}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => adjustQuantity(item.productId, -1)}
                                                disabled={item.quantity <= 1}
                                                aria-label={`Decrease ${product.name} by 1 kg`}
                                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#13231B]/15 text-[#13231B] transition-colors hover:bg-[#FAFAF7] disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                <Minus size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => adjustQuantity(item.productId, 1)}
                                                aria-label={`Increase ${product.name} by 1 kg`}
                                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#13231B]/15 text-[#13231B] transition-colors hover:bg-[#FAFAF7]"
                                            >
                                                <Plus size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => removeItem(item.productId)}
                                                aria-label={`Remove ${product.name} from cart`}
                                                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5C6760] transition-colors hover:bg-[#FAFAF7] hover:text-[#13231B]"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </ScrollReveal>
                                );
                            })}
                        </ul>

                        <ScrollReveal
                            as="aside"
                            delay={100}
                            className="rounded-3xl border border-[#13231B]/10 bg-white p-6 shadow-[0_8px_30px_rgba(19,35,27,0.06)]"
                        >
                            <h2 className="text-lg font-bold text-[#13231B]">Order summary</h2>
                            <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#13231B]/10 pt-5">
                                <span className="text-sm text-[#5C6760]">Estimated total</span>
                                <span className="text-lg font-bold text-[#13231B]">
                                    {formatNaira(total)}
                                </span>
                            </div>
                            <p className="mt-4 text-xs leading-relaxed text-[#5C6760]">
                                Estimates are shown for planning. We’ll confirm the final price and availability when you contact us.
                            </p>
                            <Button
                                text="Proceed to checkout"
                                color="dark"
                                href="/checkout"
                                className="mt-6 w-full "
                            />
                        </ScrollReveal>
                    </div>
                )}
            </div>
        </section>
    );
}

export default CartPage;
