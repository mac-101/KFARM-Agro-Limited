import { useEffect, useRef, useState } from "react";

export default function ScrollReveal({
    as: Element = "div",
    children,
    className = "",
    delay = 0,
    style,
    ...props
}) {
    const elementRef = useRef(null);
    const [isRevealed, setIsRevealed] = useState(
        () =>
            typeof window === "undefined" ||
            typeof window.matchMedia !== "function" ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
            typeof window.IntersectionObserver === "undefined"
    );

    useEffect(() => {
        const element = elementRef.current;
        if (!element || isRevealed) return undefined;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setIsRevealed(true);
                observer.unobserve(entry.target);
            },
            { rootMargin: "0px 0px -32px 0px", threshold: 0.08 }
        );
        observer.observe(element);

        return () => observer.disconnect();
    }, [isRevealed]);

    return (
        <Element
            {...props}
            ref={elementRef}
            className={`scroll-reveal ${isRevealed ? "is-revealed" : ""} ${className}`}
            style={{
                ...style,
                "--scroll-reveal-delay": `${delay}ms`,
            }}
        >
            {children}
        </Element>
    );
}
