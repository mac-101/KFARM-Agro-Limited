import { createAuthClient } from "@neon/neon-js/auth";

let authClient;

export function getNeonAuthClient() {
    const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
    if (!authUrl) {
        throw new Error(
            "Admin sign-in is not configured. Add VITE_NEON_AUTH_URL to the app environment."
        );
    }
    if (!authClient) {
        authClient = createAuthClient(authUrl);
    }
    return authClient;
}

export async function getNeonSessionToken() {
    const { data } = await getNeonAuthClient().getSession();
    const token = data?.session?.token;
    return typeof token === "string" && token.length > 0 ? token : null;
}

export async function verifyAdminSession(accessToken) {
    const response = await fetch("/api/admin/session", {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
    });
    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response. Please try again.");
    }

    if (!response.ok) {
        const error = new Error(result?.error || "Could not verify admin access.");
        error.status = response.status;
        throw error;
    }
    return result.user;
}

export async function checkAdminEmail(email) {
    const response = await fetch("/api/admin/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        cache: "no-store",
    });
    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response. Please try again.");
    }

    if (!response.ok) {
        const error = new Error(result?.error || "Could not verify admin access.");
        error.status = response.status;
        throw error;
    }
    return result.eligible === true;
}

async function requestAdminApi(path, options = {}) {
    const accessToken = await getNeonSessionToken();
    if (!accessToken) {
        const error = new Error("Your admin session has expired. Sign in again.");
        error.status = 401;
        throw error;
    }

    const response = await fetch(path, {
        ...options,
        cache: "no-store",
        headers: {
            ...options.headers,
            Authorization: `Bearer ${accessToken}`,
        },
    });
    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response. Please try again.");
    }

    if (!response.ok) {
        const error = new Error(result?.error || "The admin request failed.");
        error.status = response.status;
        throw error;
    }
    return result;
}

export function getAdminOrders({ page, status, fulfillment, search }) {
    const query = new URLSearchParams({
        page: String(page),
        status,
        fulfillment,
        search,
    });
    return requestAdminApi(`/api/admin/orders?${query}`);
}

export function updateAdminOrderStatus(id, status) {
    return requestAdminApi("/api/admin/orders/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
    });
}
