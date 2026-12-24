import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { createServer } from "vite";

test("Vite dev server routes payment, order, and admin authentication APIs", async () => {
    const previousEnvironment = {
        DATABASE_URL: process.env.DATABASE_URL,
        PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY,
        NEON_AUTH_JWKS_URL: process.env.NEON_AUTH_JWKS_URL,
        ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    };
    process.env.DATABASE_URL = "postgresql://local:local@localhost:5432/local";
    process.env.PAYSTACK_SECRET_KEY = "sk_test_local";
    process.env.NEON_AUTH_JWKS_URL = "https://auth.example.com/jwks";
    process.env.ADMIN_EMAILS = "admin@example.com";

    const viteServer = await createServer({
        configFile: fileURLToPath(new URL("../vite.config.js", import.meta.url)),
        logLevel: "silent",
        server: {
            host: "127.0.0.1",
            port: 0,
            strictPort: true,
        },
    });

    try {
        await viteServer.listen();
        const address = viteServer.httpServer.address();
        assert.ok(address && typeof address === "object");
        const baseUrl = `http://127.0.0.1:${address.port}`;
        const requests = [
            fetch(`${baseUrl}/api/payments/initialize`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Connection: "close" },
                body: "{}",
            }),
            fetch(`${baseUrl}/api/payments/verify`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Connection: "close" },
                body: "{}",
            }),
            fetch(`${baseUrl}/api/orders/track?code=invalid`, {
                headers: { Connection: "close" },
            }),
            fetch(`${baseUrl}/api/orders/location`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Connection: "close" },
                body: "{}",
            }),
            fetch(`${baseUrl}/api/admin/session`, {
                headers: { Connection: "close" },
            }),
            fetch(`${baseUrl}/api/admin/eligibility`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Connection: "close",
                },
                body: JSON.stringify({ email: " ADMIN@EXAMPLE.COM " }),
            }),
            fetch(`${baseUrl}/api/admin/eligibility`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Connection: "close",
                },
                body: JSON.stringify({ email: "other@example.com" }),
            }),
            fetch(`${baseUrl}/api/admin/eligibility`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Connection: "close",
                },
                body: JSON.stringify({ email: "invalid" }),
            }),
            fetch(`${baseUrl}/api/admin/orders`, {
                headers: { Connection: "close" },
            }),
            fetch(`${baseUrl}/api/admin/orders/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Connection: "close" },
                body: JSON.stringify({ id: "1", status: "delivered" }),
            }),
            fetch(`${baseUrl}/api/admin/orders/status`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Connection: "close" },
                body: "{}",
            }),
        ];

        const responses = await Promise.all(requests);
        assert.deepEqual(
            responses.map((response) => response.status),
            [400, 400, 400, 400, 401, 200, 403, 400, 401, 401, 405]
        );
        for (const response of responses) {
            assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
        }
        assert.deepEqual(await responses[5].json(), { eligible: true });
        for (const index of [0, 1, 2, 3, 4, 6, 7, 8, 9, 10]) {
            assert.equal(typeof (await responses[index].json()).error, "string");
        }
    } finally {
        await viteServer.close();
        for (const [key, value] of Object.entries(previousEnvironment)) {
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }
    }
});
