import { createRemoteJWKSet, errors, jwtVerify } from "jose";

let cachedJwksUrl = "";
let cachedJwks;

export function getAdminEmailAllowlist() {
    return (process.env.ADMIN_EMAILS ?? "")
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);
}

export function isAdminEmailAllowed(email) {
    return getAdminEmailAllowlist().includes(email.trim().toLowerCase());
}

function getRemoteJwks(url) {
    if (url !== cachedJwksUrl) {
        cachedJwksUrl = url;
        cachedJwks = createRemoteJWKSet(new URL(url));
    }
    return cachedJwks;
}

function isInvalidTokenError(error) {
    return [
        errors.JWTExpired,
        errors.JWTClaimValidationFailed,
        errors.JWSSignatureVerificationFailed,
        errors.JWKSNoMatchingKey,
        errors.JWTInvalid,
        errors.JWSInvalid,
        errors.JOSEAlgNotAllowed,
    ].some((ErrorType) => error instanceof ErrorType);
}

export async function authorizeAdminRequest(request) {
    const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
    const allowedEmails = getAdminEmailAllowlist();

    if (!jwksUrl || allowedEmails.length === 0) {
        return {
            ok: false,
            status: 503,
            error: "Admin authentication is not configured on the server.",
        };
    }

    let parsedJwksUrl;
    try {
        parsedJwksUrl = new URL(jwksUrl);
    } catch {
        return {
            ok: false,
            status: 503,
            error: "Admin authentication has an invalid JWKS URL configuration.",
        };
    }
    if (parsedJwksUrl.protocol !== "https:") {
        return {
            ok: false,
            status: 503,
            error: "The admin JWKS URL must use HTTPS.",
        };
    }

    const authorization = request.headers?.authorization;
    const token =
        typeof authorization === "string" &&
        authorization.startsWith("Bearer ")
            ? authorization.slice("Bearer ".length).trim()
            : "";
    if (!token) {
        return {
            ok: false,
            status: 401,
            error: "Sign in to access the admin area.",
        };
    }

    let payload;
    try {
        ({ payload } = await jwtVerify(token, getRemoteJwks(parsedJwksUrl.href)));
    } catch (error) {
        if (isInvalidTokenError(error)) {
            return {
                ok: false,
                status: 401,
                error: "Your session is invalid or expired. Sign in again.",
            };
        }
        throw error;
    }

    const email =
        typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    if (!email || typeof payload.sub !== "string" || payload.sub.length === 0) {
        return {
            ok: false,
            status: 401,
            error: "The signed-in session has no valid user identity.",
        };
    }
    if (!allowedEmails.includes(email)) {
        return {
            ok: false,
            status: 403,
            error: "This account is not authorized to access the admin area.",
        };
    }

    return { ok: true, user: { email } };
}
