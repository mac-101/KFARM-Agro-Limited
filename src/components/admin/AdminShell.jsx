import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
    ArrowUpRight,
    ClipboardList,
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
} from "lucide-react";
import Button from "../button";
import Logo from "../../assets/logo.png";

const NAV_ITEMS = [
    { label: "Orders", to: "/admin/orders", icon: ClipboardList },
];

function SidebarContent({ expanded, onToggle, onNavigate }) {
    return (
        <>
            <div className={`flex min-h-[72px] items-center ${expanded ? "justify-between px-4" : "justify-center px-2"}`}>
                <NavLink
                    to="/admin/orders"
                    onClick={onNavigate}
                    className={`flex min-w-0 items-center gap-3 ${expanded ? "" : "justify-center"}`}
                    aria-label="KFARM admin orders"
                >
                    {expanded ? (
                        <>
                            <img src={Logo} alt="" className="h-10 w-10 object-contain" />
                            <span className="min-w-0">
                                <span className="block text-sm font-bold tracking-wide text-[#13231B]">
                                    KFARM
                                </span>
                                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5C6760]">
                                    Administration
                                </span>
                            </span>
                        </>
                    ) : (
                        <></>
                        // <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B4332] text-[#A6D83B]">
                        //     <Fish size={23} aria-hidden="true" />
                        // </span>
                    )}
                </NavLink>

                <button
                    type="button"
                    onClick={onToggle}
                    aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
                    aria-expanded={expanded}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-[#1B4332] transition-colors hover:bg-[#F6F2E9] ${
                        expanded ? "" : "absolute top-5 z-10 bg-white shadow-sm"
                    }`}
                >
                    {expanded ? (
                        <PanelLeftClose size={18} aria-hidden="true" />
                    ) : (
                        <PanelLeftOpen size={18} aria-hidden="true" />
                    )}
                </button>
            </div>

            <div className="mx-3 border-t border-[#1B4332]/10" />

            <nav aria-label="Admin navigation" className="flex-1 space-y-1 px-2 py-5">
                {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        onClick={onNavigate}
                        title={expanded ? undefined : label}
                        className={({ isActive }) =>
                            `flex min-h-11 items-center gap-3 rounded-full px-3 text-sm font-semibold transition-colors ${
                                isActive
                                    ? "bg-[#1B4332] text-white"
                                    : "text-[#34483F] hover:bg-[#F6F2E9]"
                            } ${expanded ? "" : "justify-center"}`
                        }
                    >
                        <Icon size={19} aria-hidden="true" />
                        {expanded && <span>{label}</span>}
                    </NavLink>
                ))}
            </nav>

            <div className="mx-3 border-t border-[#1B4332]/10" />
            <a
                href="/"
                title={expanded ? undefined : "View storefront"}
                className={`m-2 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#34483F] transition-colors hover:bg-[#F6F2E9] ${
                    expanded ? "" : "justify-center"
                }`}
            >
                <ArrowUpRight size={18} aria-hidden="true" />
                {expanded && <span>View storefront</span>}
            </a>
        </>
    );
}

function MobileSidebar({ expanded, onToggle, onNavigate }) {
    return (
        <aside
            id="mobile-admin-sidebar"
            aria-label="Admin navigation"
            className={`fixed inset-y-3 left-3 z-[70] flex h-[calc(100dvh-1.5rem)] flex-col overflow-visible rounded-[35px] border border-[#1B4332]/10 bg-white shadow-[0_8px_32px_rgba(19,35,27,0.16)] transition-[width] duration-300 sm:inset-y-5 sm:left-5 sm:h-[calc(100dvh-2.5rem)] md:hidden ${
                expanded ? "w-64" : "w-[60px]"
            }`}
        >
            <SidebarContent
                expanded={expanded}
                onToggle={onToggle}
                onNavigate={onNavigate}
            />
        </aside>
    );
}

export default function AdminShell({
    user,
    onSignOut,
    signOutError,
    children,
}) {
    const mobileMenuButtonRef = useRef(null);
    const mobileMenuRef = useRef(null);
    const [sidebarExpanded, setSidebarExpanded] = useState(false);
    const [mobileSidebarExpanded, setMobileSidebarExpanded] = useState(false);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [isSigningOut, setIsSigningOut] = useState(false);
    const location = useLocation();
    const pageTitle = location.pathname.startsWith("/admin/orders")
        ? "Orders"
        : "Administration";

    useEffect(() => {
        if (!mobileSidebarOpen) return undefined;

        const closeOnEscape = (event) => {
            if (event.key === "Escape") {
                setMobileSidebarOpen(false);
                mobileMenuButtonRef.current?.focus();
            }
        };
        const closeOnOutsideClick = (event) => {
            if (!mobileMenuRef.current?.contains(event.target)) {
                setMobileSidebarOpen(false);
            }
        };

        window.addEventListener("keydown", closeOnEscape);
        document.addEventListener("pointerdown", closeOnOutsideClick);

        return () => {
            window.removeEventListener("keydown", closeOnEscape);
            document.removeEventListener("pointerdown", closeOnOutsideClick);
        };
    }, [mobileSidebarOpen]);

    const handleSignOut = async () => {
        setIsSigningOut(true);
        try {
            await onSignOut();
        } finally {
            setIsSigningOut(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F6F2E9] text-[#13231B]">
            <div className="mx-auto flex min-h-screen max-w-[1920px] gap-3 p-3 sm:gap-5 sm:p-5">
                <aside
                    className={`relative hidden shrink-0 flex-col rounded-[35px] self-start overflow-visible border border-[#1B4332]/10 bg-white shadow-[0_8px_32px_rgba(19,35,27,0.07)] transition-[width] duration-300 ease-out md:sticky md:top-5 md:flex md:h-[calc(100svh-2.5rem)] ${
                        sidebarExpanded ? "w-64 " : "w-[60px]"
                    }`}
                >
                    <SidebarContent
                        expanded={sidebarExpanded}
                        onToggle={() => setSidebarExpanded((current) => !current)}
                    />
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <div
                        ref={mobileMenuRef}
                        className="sticky top-3 z-40 mb-5 flex items-center gap-2 sm:top-5 sm:mb-7 md:block"
                    >
                        <button
                            ref={mobileMenuButtonRef}
                            type="button"
                            onClick={() =>
                                setMobileSidebarOpen((current) => !current)
                            }
                            aria-label={
                                mobileSidebarOpen
                                    ? "Collapse admin navigation"
                                    : "Expand admin navigation"
                            }
                            aria-expanded={mobileSidebarOpen}
                            aria-controls="mobile-admin-sidebar"
                            className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full border border-[#1B4332]/10 bg-white text-[#1B4332] shadow-[0_8px_32px_rgba(19,35,27,0.06)] transition-colors hover:bg-[#F6F2E9] md:hidden"
                        >
                            <Menu size={22} aria-hidden="true" />
                        </button>
                        <header className="flex min-h-[60px] min-w-0 flex-1 items-center justify-between gap-3 rounded-full border border-[#1B4332]/10 bg-white px-4 shadow-[0_8px_32px_rgba(19,35,27,0.06)] sm:px-6">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex min-w-0 items-end">
                                    <p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-[#5C6760] sm:block">
                                        KFARM administration
                                    </p>
                                    <h1 className="truncate text-lg font-bold text-[#13231B] sm:mt-0.5 sm:text-xl">
                                        {pageTitle}
                                    </h1>
                                </div>
                            </div>

                            <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                                <div className="hidden min-w-0 text-right sm:block">
                                    <p className="max-w-56 truncate text-sm font-semibold">
                                        {user?.email}
                                    </p>
                                    <p className="text-xs text-[#5C6760]">Administrator</p>
                                </div>
                                <Button
                                    as="button"
                                    text={isSigningOut ? "Signing out" : "Sign out"}
                                    ariaLabel="Sign out of admin"
                                    color="dark"
                                    disabled={isSigningOut}
                                    onClick={handleSignOut}
                                    className="min-h-10 text-xs font-semibold sm:text-sm"
                                />
                            </div>
                        </header>
                        {mobileSidebarOpen && (
                            <MobileSidebar
                                expanded={mobileSidebarExpanded}
                                onToggle={() =>
                                    setMobileSidebarExpanded((current) => !current)
                                }
                                onNavigate={() => setMobileSidebarOpen(false)}
                            />
                        )}
                    </div>

                    {signOutError && (
                        <p
                            role="alert"
                            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                            {signOutError}
                        </p>
                    )}
                    <main className="min-w-0 flex-1">{children}</main>

                    <footer className="mt-8 flex flex-col gap-2 border-t border-[#1B4332]/10 py-5 text-xs text-[#5C6760] sm:flex-row sm:items-center sm:justify-between">
                        <span>© {new Date().getFullYear()} KFARM Agro Limited</span>
                        <span>Secure order management</span>
                    </footer>
                </div>
            </div>
        </div>
    );
}
