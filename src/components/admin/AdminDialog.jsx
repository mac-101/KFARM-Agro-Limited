import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function AdminDialog({
    children,
    labelledBy,
    onClose,
    variant = "modal",
}) {
    const panelRef = useRef(null);
    const closeRef = useRef(onClose);

    useEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        const panel = panelRef.current;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                closeRef.current?.();
                return;
            }
            if (event.key !== "Tab" || !panel) return;

            const focusable = Array.from(
                panel.querySelectorAll(FOCUSABLE_SELECTOR)
            );
            if (focusable.length === 0) {
                event.preventDefault();
                panel.focus();
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.body.style.overflow = "hidden";
        panel?.focus();
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
            if (previousFocus instanceof HTMLElement) previousFocus.focus();
        };
    }, []);

    const isDrawer = variant === "drawer";

    return (
        <div
            className={`admin-dialog-backdrop fixed inset-0 z-[90] flex bg-[#13231B]/45 p-3 backdrop-blur-[2px] ${
                isDrawer
                    ? "items-end justify-center sm:items-center md:items-stretch md:justify-end md:p-0"
                    : "items-center justify-center"
            }`}
        >
            <button
                type="button"
                aria-label="Close dialog"
                onClick={() => closeRef.current?.()}
                className="absolute inset-0 h-full w-full cursor-default"
            />
            <section
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                tabIndex={-1}
                className={`admin-dialog-panel ${isDrawer ? "admin-dialog-panel-drawer" : ""} relative z-10 flex min-h-0 w-full flex-col overflow-hidden bg-white text-[#13231B] shadow-[0_24px_80px_rgba(19,35,27,0.25)] outline-none ${
                    isDrawer
                        ? "max-h-[calc(100dvh-1.5rem)] rounded-2xl sm:max-w-xl md:h-full md:max-h-none md:max-w-[min(620px,calc(100vw-5rem))] md:rounded-none md:rounded-l-3xl"
                        : "max-h-[calc(100dvh-1.5rem)] max-w-xl rounded-2xl"
                }`}
            >
                {children}
            </section>
        </div>
    );
}
