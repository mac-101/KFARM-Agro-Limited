import { authorizeAdminRequest } from "../../server/adminAuth.js";

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Method not allowed." });
    }

    try {
        const authorization = await authorizeAdminRequest(req);
        if (!authorization.ok) {
            return res
                .status(authorization.status)
                .json({ error: authorization.error });
        }
        return res.status(200).json({ user: authorization.user });
    } catch (error) {
        console.error("Could not verify admin session.", error);
        return res.status(503).json({
            error: "Admin authentication is temporarily unavailable.",
        });
    }
}
