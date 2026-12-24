import { getAdminEmailAllowlist, isAdminEmailAllowed } from "../../server/adminAuth.js";
import { readRequestBody } from "../../server/checkout.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Method not allowed." });
    }

    const body = readRequestBody(req.body);
    const email =
        typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ error: "Enter a valid email address." });
    }
    if (getAdminEmailAllowlist().length === 0) {
        return res.status(503).json({
            error: "Admin email access is not configured on the server.",
        });
    }
    if (!isAdminEmailAllowed(email)) {
        return res.status(403).json({
            error: "This email is not authorized for the KFARM admin area. <a href=\"mailto:admin@kfarm.com\">Contact</a> the site administrator for assistance.",
        });
    }

    return res.status(200).json({ eligible: true });
}
