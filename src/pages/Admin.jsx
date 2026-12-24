import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Fish,
    LoaderCircle,
    ShieldCheck,
} from "lucide-react";
import {
    checkAdminEmail,
    getNeonAuthClient,
    getNeonSessionToken,
    verifyAdminSession,
} from "../auth/neonAuth";
import { buildAdminSupportUrl } from "../components/admin/adminSupport";
import ScrollReveal from "../components/ScrollReveal";
import AdminOrdersPage from "./admin/AdminOrdersPage";

function getAdminSupportUrl(email) {
    const emailContext = email.trim()
        ? ` My email is ${email.trim()}.`
        : "";
    const message = `Hi, I need help getting access to the KFARM admin area.${emailContext}`;
    return buildAdminSupportUrl(message);
}

function AdminPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const [pageState, setPageState] = useState({
        status: "checking",
        user: null,
        error: "",
    });
    const [step, setStep] = useState("email");
    const [authMode, setAuthMode] = useState("sign-in");
    const [email, setEmail] = useState("");
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [isCheckingEmail, setIsCheckingEmail] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [signOutError, setSignOutError] = useState("");

    useEffect(() => {
        let active = true;

        async function restoreSession() {
            try {
                const accessToken = await getNeonSessionToken();
                if (!accessToken) {
                    if (active) {
                        setPageState({
                            status: "signed-out",
                            user: null,
                            error: "",
                        });
                    }
                    return;
                }

                const user = await verifyAdminSession(accessToken);
                if (active) {
                    setPageState({ status: "authorized", user, error: "" });
                }
            } catch (error) {
                if (!active) return;
                setPageState({
                    status: error.status === 403 ? "forbidden" : "signed-out",
                    user: null,
                    error:
                        error.status === 401
                            ? "Your session has expired. Please sign in again."
                            : error.message,
                });
            }
        }

        restoreSession();
        return () => {
            active = false;
        };
    }, []);

    const handleCheckEmail = async (event) => {
        event.preventDefault();
        setIsCheckingEmail(true);
        setPageState((current) => ({ ...current, error: "" }));

        try {
            const normalizedEmail = email.trim().toLowerCase();
            await checkAdminEmail(normalizedEmail);
            setEmail(normalizedEmail);
            setAuthMode("sign-in");
            setStep("credentials");
        } catch (error) {
            setPageState({
                status: error.status === 403 ? "forbidden" : "signed-out",
                user: null,
                error:
                    error.message ||
                    "Could not check admin access. Please try again.",
            });
        } finally {
            setIsCheckingEmail(false);
        }
    };

    const handleAuthSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setPageState((current) => ({ ...current, error: "" }));

        try {
            const auth = getNeonAuthClient();
            if (authMode === "sign-up") {
                await auth.signUp.email({
                    email,
                    name: name.trim(),
                    password,
                });
            } else {
                await auth.signIn.email({ email, password });
            }
            const accessToken = await getNeonSessionToken();

            if (!accessToken && authMode === "sign-up") {
                setAuthMode("sign-in");
                setPassword("");
                setPageState({
                    status: "signed-out",
                    user: null,
                    error:
                        "Account created. Check your email for verification if required, then sign in.",
                });
                return;
            }
            if (!accessToken) {
                throw new Error(
                    "No active session was returned. Please try again."
                );
            }

            const user = await verifyAdminSession(accessToken);
            setSignOutError("");
            setPageState({ status: "authorized", user, error: "" });
            setPassword("");
        } catch (error) {
            setPageState({
                status: error.status === 403 ? "forbidden" : "signed-out",
                user: null,
                error:
                    error.message ||
                    "Could not authenticate. Check your details and try again.",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSignOut = async () => {
        setSignOutError("");
        try {
            await getNeonAuthClient().signOut();
            setStep("email");
            setPageState({ status: "signed-out", user: null, error: "" });
            navigate("/admin", { replace: true });
        } catch (error) {
            setSignOutError(
                error.message || "Could not sign out. Please try again."
            );
        }
    };

    const handleSessionExpired = (error) => {
        setStep("email");
        setPageState({
            status: "signed-out",
            user: null,
            error: error.message || "Your session has expired. Sign in again.",
        });
        navigate("/admin", { replace: true });
    };

    const returnToEmailStep = () => {
        setPassword("");
        setStep("email");
        setPageState((current) => ({ ...current, error: "" }));
    };

    const isAuthorized = pageState.status === "authorized";
    const isChecking = pageState.status === "checking";
    const isForbidden = pageState.status === "forbidden";

    if (isAuthorized) {
        if (location.pathname !== "/admin/orders") {
            return <Navigate to="/admin/orders" replace />;
        }
        return (
            <AdminOrdersPage
                user={pageState.user}
                onSignOut={handleSignOut}
                onSessionExpired={handleSessionExpired}
                signOutError={signOutError}
            />
        );
    }

    return (
        <div className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#FAFAF7] px-5 py-8 text-[#13231B] sm:px-8">
            <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 -z-10 h-[34%] rounded-t-[48%] bg-[#A6D83B]"
            />
            <div className="mx-auto w-full max-w-xl">
                <ScrollReveal className="mx-auto mb-8 flex w-fit items-center gap-3 rounded-full border-2 border-[#13231B]/10 bg-white px-6 py-3 shadow-[0_4px_16px_rgba(19,35,27,0.08)]">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1B4332] text-[#A6D83B]">
                        <Fish size={21} aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold tracking-wide sm:text-base">
                        KFARM <span className="font-medium">ADMIN</span>
                    </span>
                </ScrollReveal>

                <ScrollReveal
                    as="section"
                    delay={100}
                    className="overflow-hidden rounded-[2rem] border-[3px] border-[#13231B]/10 bg-white shadow-[0_12px_40px_rgba(19,35,27,0.1)]"
                >
                    <div className="border-b-[3px] border-[#13231B]/10 px-6 py-8 text-center sm:px-10 sm:py-10">
                        {/* <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A6D83B]/30 text-[#1B4332]">
                            <ShieldCheck size={28} aria-hidden="true" />
                        </span>
                        <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-[#5C6760]">
                            Secure staff access
                        </p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                            Admin access
                        </h1> */}
                        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#5C6760]">
                            Use an approved email to sign in or create your admin account.
                        </p>
                    </div>

                    <div className="px-6 py-7 sm:px-10 sm:py-9">
                        {isChecking ? (
                            <div
                                role="status"
                                className="flex items-center justify-center gap-3 py-8 text-sm font-medium text-[#5C6760]"
                            >
                                <LoaderCircle
                                    size={20}
                                    className="motion-safe:animate-spin text-[#1B4332]"
                                    aria-hidden="true"
                                />
                                Checking your session…
                            </div>
                        ) : step === "email" ? (
                            <form onSubmit={handleCheckEmail} className="space-y-5">
                                <label className="block">
                                    <span className="mb-2 block text-sm font-semibold">
                                        Administrator email
                                    </span>
                                    <input
                                        type="email"
                                        name="email"
                                        autoComplete="email"
                                        required
                                        value={email}
                                        onChange={(event) =>
                                            setEmail(event.target.value)
                                        }
                                        placeholder="admin@example.com"
                                        className="min-h-12 w-full rounded-xl border-2 border-[#13231B]/15 bg-white px-4 py-3 text-base outline-none transition focus:border-[#1B4332] focus:ring-4 focus:ring-[#A6D83B]/30"
                                    />
                                </label>

                                {pageState.error && (
                                    <p
                                        role="alert"
                                        className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                                            isForbidden
                                                ? "bg-amber-50 text-amber-900"
                                                : "bg-red-50 text-red-800"
                                        }`}
                                    >
                                        {pageState.error}
                                        {isForbidden && (
                                            <>
                                                {" "}
                                                <a
                                                    href={getAdminSupportUrl(email)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="ml-1 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                                                >
                                                    Contact developer
                                                </a>
                                            </>
                                        )}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={isCheckingEmail}
                                    className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#A6D83B] px-5 py-3 font-bold text-[#13231B] transition-colors hover:brightness-95 disabled:cursor-wait disabled:opacity-70"
                                >
                                    {isCheckingEmail ? (
                                        <>
                                            <LoaderCircle
                                                size={18}
                                                className="motion-safe:animate-spin"
                                                aria-hidden="true"
                                            />
                                            Checking email…
                                        </>
                                    ) : (
                                        <>
                                            Continue
                                            <ArrowRight
                                                size={18}
                                                aria-hidden="true"
                                            />
                                        </>
                                    )}
                                </button>
                                <p className="text-center text-xs leading-relaxed text-[#5C6760]">
                                    Only emails configured for KFARM administrators can continue.
                                </p>
                            </form>
                        ) : (
                            <div>
                                <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-[#FAFAF7] px-4 py-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium text-[#5C6760]">
                                            Approved administrator
                                        </p>
                                        <p className="truncate text-sm font-semibold">
                                            {email}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={returnToEmailStep}
                                        className="shrink-0 text-sm font-semibold text-[#1B4332] underline underline-offset-4"
                                    >
                                        Change
                                    </button>
                                </div>

                                <div className="mb-5 grid grid-cols-2 rounded-xl bg-[#FAFAF7] p-1">
                                    {[
                                        { id: "sign-in", label: "Sign in" },
                                        { id: "sign-up", label: "Create account" },
                                    ].map((option) => (
                                        <button
                                            key={option.id}
                                            type="button"
                                            onClick={() => {
                                                setAuthMode(option.id);
                                                setPageState((current) => ({
                                                    ...current,
                                                    error: "",
                                                }));
                                            }}
                                            aria-pressed={authMode === option.id}
                                            className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                                                authMode === option.id
                                                    ? "bg-[#A6D83B]/50 text-[#13231B] shadow-sm"
                                                    : "text-[#5C6760] hover:text-[#13231B]"
                                            }`}
                                        >
                                            {option.label}
                                        </button>
                                    ))}
                                </div>

                                <form
                                    onSubmit={handleAuthSubmit}
                                    className="space-y-5"
                                >
                                    {authMode === "sign-up" && (
                                        <label className="block">
                                            <span className="mb-2 block text-sm font-semibold">
                                                Your name
                                            </span>
                                            <input
                                                type="text"
                                                name="name"
                                                autoComplete="name"
                                                required
                                                value={name}
                                                onChange={(event) =>
                                                    setName(event.target.value)
                                                }
                                                className="min-h-12 w-full rounded-xl border-2 border-[#13231B]/15 bg-white px-4 py-3 text-base outline-none transition focus:border-[#1B4332] focus:ring-4 focus:ring-[#A6D83B]/30"
                                            />
                                        </label>
                                    )}
                                    <label className="block">
                                        <span className="mb-2 block text-sm font-semibold">
                                            Password
                                        </span>
                                        <input
                                            type="password"
                                            name="password"
                                            autoComplete={
                                                authMode === "sign-up"
                                                    ? "new-password"
                                                    : "current-password"
                                            }
                                            minLength={
                                                authMode === "sign-up"
                                                    ? 8
                                                    : undefined
                                            }
                                            required
                                            value={password}
                                            onChange={(event) =>
                                                setPassword(event.target.value)
                                            }
                                            className="min-h-12 w-full rounded-xl border-2 border-[#13231B]/15 bg-white px-4 py-3 text-base outline-none transition focus:border-[#1B4332] focus:ring-4 focus:ring-[#A6D83B]/30"
                                        />
                                        {authMode === "sign-up" && (
                                            <span className="mt-2 block text-xs text-[#5C6760]">
                                                Use at least 8 characters.
                                            </span>
                                        )}
                                    </label>

                                    {pageState.error && (
                                        <p
                                            role="alert"
                                            className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                                                isForbidden
                                                    ? "bg-amber-50 text-amber-900"
                                                    : "bg-red-50 text-red-800"
                                            }`}
                                        >
                                            {pageState.error}
                                            {isForbidden && (
                                                <>
                                                    {" "}
                                                    <a
                                                        href={getAdminSupportUrl(email)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="ml-1 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                                                    >

                                                        Contact developer
                                                    </a>
                                                </>
                                            )}
                                        </p>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#13231B] px-5 py-3 font-bold text-white transition-colors hover:bg-[#1B4332] disabled:cursor-wait disabled:opacity-70"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <LoaderCircle
                                                    size={18}
                                                    className="motion-safe:animate-spin"
                                                    aria-hidden="true"
                                                />
                                                {authMode === "sign-up"
                                                    ? "Creating account…"
                                                    : "Signing in…"}
                                            </>
                                        ) : (
                                            <>
                                                {authMode === "sign-up"
                                                    ? "Create admin account"
                                                    : "Sign in securely"}
                                                <ArrowRight
                                                    size={18}
                                                    aria-hidden="true"
                                                />
                                            </>
                                        )}
                                    </button>
                                </form>

                                <button
                                    type="button"
                                    onClick={returnToEmailStep}
                                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] hover:text-[#13231B]"
                                >
                                    <ArrowLeft size={16} aria-hidden="true" />
                                    Back to email
                                </button>
                            </div>
                        )}
                    </div>
                </ScrollReveal>
            </div>
        </div>
    );
}

export default AdminPage;
