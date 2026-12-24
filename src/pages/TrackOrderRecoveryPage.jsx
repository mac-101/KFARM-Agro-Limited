import { useState } from "react";
import { ArrowLeft, Mail, Search } from "lucide-react";
import { Link } from "react-router-dom";
import ScrollReveal from "../components/ScrollReveal";
import deliveryIllustration from "../assets/track-order-delivery.jpg";

function TrackOrderRecoveryPage() {
    const [email, setEmail] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (event) => {
        event.preventDefault();
        setSubmitted(true);
    };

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
                        Order tracking
                    </p>
                    <h1 className=" text-white text-[34px] leading-[1.14] sm:text-5xl md:text-[52px] font-bold max-w-xl">
                        Find your tracking code.
                    </h1>
                    <p className=" text-white/80 text-base md:text-lg mt-5 max-w-md leading-relaxed">
                        Search using the email address you gave us at checkout.
                    </p>
                </ScrollReveal>
            </section>

            <section className="min-h-[40vh] bg-[#FAFAF7] px-6 py-12 md:px-10 md:py-16">
                <div className="mx-auto max-w-3xl">
                    <ScrollReveal className="mb-6">
                        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#5C6760]">
                            Order recovery
                        </p>
                        <h2 className="mt-2 text-2xl font-bold text-[#13231B] md:text-3xl">
                            Look up orders by email
                        </h2>
                        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5C6760]">
                            Enter the email used when placing your order.
                        </p>
                    </ScrollReveal>

                    <ScrollReveal
                        as="form"
                        onSubmit={handleSubmit}
                        className="rounded-2xl border border-[#13231B]/8 bg-white p-4 sm:p-5"
                    >
                        <label
                            htmlFor="recovery-email"
                            className="mb-2 block text-sm font-semibold text-[#13231B]"
                        >
                            Checkout email
                        </label>
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <input
                                id="recovery-email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(event) => {
                                    setEmail(event.target.value);
                                    setSubmitted(false);
                                }}
                                placeholder="you@example.com"
                                className="min-w-0 flex-1 rounded-xl border border-[#13231B]/15 bg-[#FAFAF7] px-4 py-3.5 text-[#13231B] outline-none transition-shadow placeholder:text-[#5C6760]/60 focus:border-[#1B4332] focus:ring-2 focus:ring-[#A6D83B]/50"
                            />
                            <button
                                type="submit"
                                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#13231B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A6D83B]"
                            >
                                <Search size={17} aria-hidden="true" />
                                Find my orders
                            </button>
                        </div>
                        {submitted && (
                            <p
                                role="status"
                                className="mt-4 border-l-2 border-[#A6D83B] bg-[#FAFAF7] px-4 py-3 text-sm leading-relaxed text-[#5C6760]"
                            >
                                Email lookup isn’t connected yet, so no orders were searched. To recover a code now, contact KFARM and share the email used at checkout.
                            </p>
                        )}
                    </ScrollReveal>

                    <ScrollReveal
                        delay={100}
                        className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm"
                    >
                        <Link
                            to="/track-order"
                            className="inline-flex items-center gap-2 font-semibold text-[#1B4332] hover:underline"
                        >
                            <ArrowLeft size={16} aria-hidden="true" />
                            Back to tracking
                        </Link>
                        <Link
                            to="/contact"
                            className="inline-flex items-center gap-2 font-semibold text-[#1B4332] hover:underline"
                        >
                            <Mail size={16} aria-hidden="true" />
                            Contact KFARM
                        </Link>
                    </ScrollReveal>
                </div>
            </section>
        </>
    );
}

export default TrackOrderRecoveryPage;
