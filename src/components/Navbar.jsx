import { useEffect, useRef, useState } from "react";
import { ShoppingCart } from "lucide-react";
import Logo from "../assets/logo.png";
import { CART_UPDATED_EVENT, getSavedCart } from "../utils/fishCart";

const ANNOUNCEMENT_MESSAGES = [
    "Fresh catfish and tilapia available now",
    "Welcome to KFARM Agro Limited",
    "Wholesale supply for restaurants, retailers, and businesses",
    "Learn practical fishery skills with our courses",
];

function WaterNavLink({ item, mobile = false, open, onClick }) {
    const [activated, setActivated] = useState(false);
    const navigationTimer = useRef(null);
    const className = mobile
        ? `group relative w-fit py-1 text-[16px] font-medium transition-[opacity,transform,color] duration-300 ${
            open
                ? "translate-x-0 opacity-100 text-[#1B4332]/80 hover:text-[#1B4332]"
                : "-translate-x-2 opacity-0 text-[#1B4332]/80"
        }`
        : "group relative text-[15px] text-[#1B4332]/80 transition-colors hover:text-[#1B4332]";

    useEffect(
        () => () => window.clearTimeout(navigationTimer.current),
        []
    );

    const handleClick = (event) => {
        const shouldPlayWave =
            mobile &&
            window.innerWidth < 768 &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (!shouldPlayWave) {
            onClick?.();
            return;
        }

        event.preventDefault();
        window.clearTimeout(navigationTimer.current);
        setActivated(true);
        navigationTimer.current = window.setTimeout(() => {
            onClick?.();
            window.location.assign(item.link);
        }, 900);
    };

    return (
        <a
            href={item.link}
            onClick={handleClick}
            tabIndex={mobile && !open ? -1 : undefined}
            className={className}
        >
            {item.text}
            <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 -bottom-2 h-[10px] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${
                    activated ? "opacity-100" : ""
                }`}
            >
                <svg
                    viewBox="0 0 100 12"
                    preserveAspectRatio="none"
                    className="h-full w-full overflow-visible"
                >
                    <path
                        d="M 0 6 C 5 6 5 2 10 2 S 15 10 20 10 S 25 4 30 4 S 35 1 40 1 S 45 8 50 8 S 55 11 60 11 S 65 3 70 3 S 75 7 80 7 S 85 1 90 1 S 95 6 100 6"
                        fill="none"
                        stroke="#A6D83B"
                        strokeLinecap="round"
                        strokeWidth="1.8"
                        pathLength="100"
                        className={`[stroke-dasharray:100] [stroke-dashoffset:100] ${
                            activated
                                ? "animate-[navbar-wave-reveal_850ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                                : "group-hover:animate-[navbar-wave-reveal_850ms_cubic-bezier(0.22,1,0.36,1)_forwards] group-focus-visible:animate-[navbar-wave-reveal_850ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                        } motion-reduce:animate-none`}
                    />
                </svg>
            </span>
        </a>
    );
}

function CartLink({ count }) {
    return (
        <a
            href="/cart"
            aria-label={`Open cart with ${count} ${count === 1 ? "item" : "items"}`}
            className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#1B4332] transition-colors hover:bg-[#1B4332]/5"
        >
            <ShoppingCart size={21} aria-hidden="true" />
            <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#A6D83B] px-1 text-[11px] font-bold leading-none text-[#13231B]"
            >
                {count > 99 ? "99+" : count}
            </span>
        </a>
    );
}

function Navbar() {
    const [open, setOpen] = useState(false);
    const [showRibbon, setShowRibbon] = useState(true);
    const [cartCount, setCartCount] = useState(() => getSavedCart().items.length);
    const navbarRef = useRef(null);

    useEffect(() => {
        const syncCartCount = () => setCartCount(getSavedCart().items.length);

        syncCartCount();
        window.addEventListener(CART_UPDATED_EVENT, syncCartCount);
        window.addEventListener("storage", syncCartCount);

        return () => {
            window.removeEventListener(CART_UPDATED_EVENT, syncCartCount);
            window.removeEventListener("storage", syncCartCount);
        };
    }, []);

    useEffect(() => {
        if (!open) return undefined;

        const closeOnScroll = () => setOpen(false);
        const closeOnOutsideTouch = (event) => {
            if (!navbarRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };

        window.addEventListener("scroll", closeOnScroll, { passive: true });
        document.addEventListener("touchstart", closeOnOutsideTouch, { passive: true });

        return () => {
            window.removeEventListener("scroll", closeOnScroll);
            document.removeEventListener("touchstart", closeOnOutsideTouch);
        };
    }, [open]);

    // useEffect(() => {
    //     const handleScroll = () => {
    //         setShowRibbon(window.scrollY < window.innerHeight);
    //     };

    //     handleScroll();
    //     window.addEventListener("scroll", handleScroll, { passive: true });
    //     return () => window.removeEventListener("scroll", handleScroll);
    // }, []);
    
    const links = [
        {
            text: "Home",
            link: "/"
        },
        {
            text: "Buy Fish",
            link: "/varieties-wholesale"
        },
        {
            text: "Track Order",
            link: "/track-order"
        },
        {
            text: "Learn Fishery",
            link: "/learn-fishery"
        },
        {
            text: "Contact",
            link: "/contact"
        }
    ];

    return (
        <header ref={navbarRef} className="sticky top-0 z-50 bg-[#FEFCFF]/90 backdrop-blur border-b border-[#1B4332]/10">
            

            <div className="max-w-7xl mx-auto px-6 md:px-10 h-20 flex items-center justify-between">
                {/* Brand Logo & Name */}
                <a href="/" className="flex items-center gap-2 shrink-0">
                    {/* <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                        <path
                            d="M2 15c5-9 15-9 20-4l6-4-2 8 2 8-6-4c-5 5-15 5-20-4Z"
                            fill="#1B4332"
                        />
                        <circle cx="9" cy="14" r="1.4" fill="#F6F2E9" />
                    </svg>
                    <span
                        className="text-xl tracking-tight text-[#1B4332]"
                        style={{ fontFamily: "Fraunces, serif", fontWeight: 600 }}
                    >
                        KFARM Agro Limited
                    </span> */}

                    <img src={Logo} alt="KFARM Agro Limited home" className="h-12" />
                </a>

                {/* Desktop Navigation Links */}
                <nav className="hidden md:flex items-center gap-9">
                    {links.map((l) => (
                        <WaterNavLink key={l.link} item={l} />
                    ))}
                </nav>

                <div className="hidden md:flex items-center gap-3">
                    <CartLink count={cartCount} />
                    <a
                        href="/contact"
                        className="inline-flex items-center rounded-full bg-[#1B4332] text-[#F6F2E9] px-5 py-2.5 text-[15px] hover:bg-[#12281F] transition-colors"
                    >
                        Order now
                    </a>
                </div>

                <div className="ml-auto flex items-center gap-2 md:hidden">
                    <CartLink count={cartCount} />
                    <button
                        onClick={() => setOpen((v) => !v)}
                        className="text-[#1B4332] p-2 -mr-2 focus:outline-none"
                        aria-label="Toggle menu"
                        aria-expanded={open}
                        aria-controls="mobile-navigation"
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path
                                d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                            />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile Navigation Menu */}
            <div
                id="mobile-navigation"
                aria-hidden={!open}
                className={`absolute left-0 right-0 top-full md:hidden overflow-hidden border-t border-[#1B4332]/10 bg-[#FEFCFF] px-6 shadow-lg transition-[max-height,opacity,padding] duration-300 ease-out ${
                    open
                        ? "max-h-96 py-6 opacity-100"
                        : "pointer-events-none max-h-0 py-0 opacity-0"
                }`}
            >
                <div className="flex flex-col gap-4">
                    {links.map((l) => (
                        <WaterNavLink
                            key={l.link}
                            item={l}
                            mobile
                            open={open}
                            onClick={() => setOpen(false)}
                        />
                    ))}
                    <a
                        href="/contact"
                        onClick={() => setOpen(false)}
                        tabIndex={open ? 0 : -1}
                        className={`inline-flex justify-center items-center rounded-full bg-[#1B4332] text-[#F6F2E9] px-5 py-3 text-[15px] mt-2 font-medium hover:bg-[#12281F] transition-[opacity,transform,background-color] duration-300 ${
                            open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                        }`}
                    >
                        Contact us
                    </a>
                </div>
            </div>
        </header>
    );
}

export default Navbar;