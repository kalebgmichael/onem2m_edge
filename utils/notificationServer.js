const http = require('http');

/**
 * oneM2M Notification Server
 * Receives notifications from subscriptions
 * @param {number} port - Port to listen on
 * @param {string} path - Path for notification endpoint
 * @param {string} bindAddress - Address to bind to (e.g., '0.0.0.0')
 * @returns {http.Server} The HTTP server instance
 */
function startNotificationServer(port, path, bindAddress = '0.0.0.0') {
    const server = http.createServer((req, res) => {
        if (req.method === "POST" && req.url === path) {
            let body = "";
            req.on("data", chunk => body += chunk);
            req.on("end", () => {
                try {
                    const payload = JSON.parse(body);
                    console.log("📩 RECEIVED NOTIFICATION:", JSON.stringify(payload, null, 2));
                } catch (e) {
                    console.error("Error parsing notification:", e.message);
                }
                res.writeHead(204);
                res.end();
            });
        } else {
            res.writeHead(404);
            res.end();
        }
    });

    server.listen(port, bindAddress, () => {
        console.log(`🔔 Notification listener active on http://${bindAddress}:${port}${path}`);
    });

    return server;
}

module.exports = {
    startNotificationServer
};
