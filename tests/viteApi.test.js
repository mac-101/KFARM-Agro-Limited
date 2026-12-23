import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { createServer } from "vite";

test("Vite dev server routes checkout API requests to the server handlers", async () => {
    const previousEnvironment = {
        DATABASE_URL: process.env.DATABASE_URL,
        PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY,
    };
    process.env.DATABASE_URL = "postgresql://local:local@localhost:5432/local";
    process.env.PAYSTACK_SECRET_KEY = "sk_test_local";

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
        ];

        const responses = await Promise.all(requests);
        assert.deepEqual(
            responses.map((response) => response.status),
            [400, 400, 400, 400]
        );
        for (const response of responses) {
            assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
            assert.equal(typeof (await response.json()).error, "string");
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
