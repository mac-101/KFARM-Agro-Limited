import { ChevronRight } from "lucide-react";
import { useRef, useState, useEffect } from "react";

const BUTTON_VARIANTS = {
    dark: {
        base: "bg-[#13231B] text-white hover:bg-[#1E3A2C]",
        badge: "bg-white text-[#13231B]",
    },
    light: {
        base: "bg-[#A6D83B] text-[#13231B] hover:brightness-95",
        badge: "bg-[#13231B] text-white",
    },
    outline: {
        base: "bg-transparent text-white border border-white/70 hover:border-white",
        badge: "bg-white text-[#13231B]",
    },
};

export default function Button({
    text,
    color = "dark",
    href = "#",
    width,
    className = "",
    ariaLabel = text,
    iconOnly = false,
}) {
    const variant = BUTTON_VARIANTS[color] || BUTTON_VARIANTS.dark;

    const textRef = useRef(null);
    const navigationTimer = useRef(null);
    const navigationPending = useRef(false);
    const [hover, setHover] = useState(false);
    const [textWidth, setTextWidth] = useState(0);

    const GAP = 12;
    const BADGE = 36;

    useEffect(() => {
        if (textRef.current) setTextWidth(textRef.current.offsetWidth);
    }, [text]);

    useEffect(
        () => () => window.clearTimeout(navigationTimer.current),
        []
    );

    const handleClick = (event) => {
        const hasModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        const shouldWaitForAnimation =
            !iconOnly &&
            (window.innerWidth < 768 || window.matchMedia("(hover: none)").matches) &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (!shouldWaitForAnimation || hasModifier) return;

        event.preventDefault();
        if (navigationPending.current) return;

        navigationPending.current = true;
        setHover(true);
        navigationTimer.current = window.setTimeout(() => {
            window.location.assign(href);
        }, 550);
    };

    return (
        <a
            href={href}
            aria-label={ariaLabel}
            onClick={handleClick}
            style={{width: width || undefined,
                padding: iconOnly
                ? undefined
                : hover 
                    ? "6px 6px 6px 20px"
                    : "6px 20px 6px 6px",
                transition: "padding 0.5s cubic-bezier(0.65, 0, 0.35, 1), background-color 0.3s"
            }}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => {
                if (!navigationPending.current) setHover(false);
            }}

            className={`inline-flex items-center
                 ${iconOnly
                    ? "justify-center w-11 h-11 rounded-full"
                    : "gap-3 rounded-full"}
                    ${variant.base} ${className}`}
        >
            {iconOnly ? (
                <ChevronRight size={18} className={color === "light" ? "text-[#13231B]" : "text-white"} />
            ) : (
                <>
                    <span
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 ${variant.badge}`}
                        style={{
                            transition: "transform 0.5s cubic-bezier(0.65, 0, 0.35, 1)",
                            transform: hover
                                ? `translateX(${textWidth + GAP}px) `
                                : "translateX(0) rotate(0deg)",
                        }}>
                        <ChevronRight size={16} />
                    </span>

                    <span
                        ref={textRef}
                        className="whitespace-nowrap"
                        style={{
                            transition: "transform 0.5s cubic-bezier(0.65, 0, 0.35, 1)",
                            transform: hover
                                ? `translateX(-${BADGE + GAP}px)`
                                : "translateX(0)",
                        }}>
                        {text}
                    </span>
                </>
            )}
        </a>
    );
}