const https = require('https');
const http = require('http');
const { v4: uuidv4 } = require('uuid');

/* =========================
   CONFIGURATION
========================= */

let platformURL = "https://mec-platform.etsi.org/sbxvzrh6or/mep1/meep-acme-mn-cse";
const sandboxURL = "https://mec-platform.etsi.org";
let cse_id = "";
let cse_name = "mep-cse-mn";

const AE_ID = "CSmartCar";
const App_Name = "SmartCar";
const App_Id = "N-Smart_Car_Application";
const containerName = "SmartCarContainer";

const sandbox_name = "sbxvzrh6or";
const ams_pltf = "mep1";
const remote_cse_id = "/laboai-id-in";

/* Notification server */
const server_port = 9876;
const server_ip = "0.0.0.0";
const notification_endpoint = "/notifications";
const notificationURL = `http://host.docker.internal:${server_port}${notification_endpoint}`;

/* oneM2M admin credentials */
const ADMIN_USER = "CAdmin";
const ADMIN_PASS = "ikram123";

/* =========================
   GENERIC REQUEST HELPERS
========================= */

function makeOneM2MRequest(method, url, body = '', ty = null, originator = AE_ID) {
    return new Promise((resolve, reject) => {
        const reqID = uuidv4();
        const client = url.startsWith('https') ? https : http;

        const headers = {
            'X-M2M-Origin': originator,
            'X-M2M-RI': reqID,
            'X-M2M-RVI': '5',
            'Accept': 'application/json',
            'Authorization': 'Basic ' + Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString('base64')
        };

        if (method === 'POST' && ty !== null) {
            headers['Content-Type'] = `application/json;ty=${ty}`;
        }

        if (body) {
            headers['Content-Length'] = Buffer.byteLength(body);
        }

        const req = client.request(url, { method, headers, rejectUnauthorized: false }, res => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        });

        req.on('error', err => reject(err));
        if (body) req.write(body);
        req.end();
    });
}

/* =========================
   oneM2M RESOURCES
========================= */

async function createAE() {
    const body = JSON.stringify({
        "m2m:ae": {
            "rn": App_Name,
            "api": App_Id,
            "rr": true,
            "srv": ["5"],
            "at": [remote_cse_id]
        }
    });

    const url = `${platformURL}/~${cse_id}/${cse_name}`;
    const r = await makeOneM2MRequest('POST', url, body, 2, AE_ID);

    if (![201, 409].includes(r.statusCode)) {
        throw new Error(`AE creation failed: ${r.body}`);
    }
    console.log("✓ AE ready");
}

async function createContainer() {
    const body = JSON.stringify({
        "m2m:cnt": {
            "rn": containerName,
            "mni": 10
        }
    });

    const url = `${platformURL}/~/${cse_id}/${cse_name}/${App_Name}`;
    const r = await makeOneM2MRequest('POST', url, body, 3, AE_ID);

    if (![201, 409].includes(r.statusCode)) {
        throw new Error(`Container creation failed: ${r.body}`);
    }
    console.log("✓ Container ready");
}

/* =========================
   SUBSCRIPTION (FROM GO)
========================= */

async function createSubscription() {
    console.log("Creating Subscription...");

    const body = JSON.stringify({
        "m2m:sub": {
            "rn": "DataSyncSub",
            "nu": [notificationURL],
            "nct": 1,
            "enc": { "net": [3] }
        }
    });

    const url = `${platformURL}/${cse_name}/${App_Name}/${containerName}`;
    const r = await makeOneM2MRequest('POST', url, body, 23, ADMIN_USER);

    if (![201, 409].includes(r.statusCode)) {
        throw new Error(`Subscription failed: ${r.body}`);
    }
    console.log("✓ Subscription ready");
}

/* =========================
   CONTENT INSTANCE
========================= */

async function createContentInstance(data) {
    const body = JSON.stringify({
        "m2m:cin": { "con": data }
    });

    const url = `${platformURL}/${cse_name}/${App_Name}/${containerName}`;
    await makeOneM2MRequest('POST', url, body, 4, AE_ID);
}

/* =========================
   NOTIFICATION SERVER
========================= */

function startNotificationServer() {
    const server = http.createServer((req, res) => {
        if (req.method === 'POST' && req.url === notification_endpoint) {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                console.log("\n🔔 oneM2M Notification received:");
                console.log(JSON.stringify(JSON.parse(body), null, 2));
                res.writeHead(200);
                res.end();
            });
        } else {
            res.writeHead(404);
            res.end();
        }
    });

    server.listen(server_port, server_ip, () => {
        console.log(`📡 Notification server listening on ${notificationURL}`);
    });
}

/* =========================
   MAIN
========================= */

async function main() {
    startNotificationServer();

    // Assume MEC discovery already set these (same as your existing initApp)
    cse_id = "sbxvzrh6or";
    cse_name = "mep-cse-mn";

    await createAE();
    await createContainer();
    await createSubscription();

    console.log("\n🚗 Sending telemetry...\n");

    while (true) {
        const telemetry = JSON.stringify({
            speed: Math.floor(Math.random() * 40 + 40),
            fuel: Math.floor(Math.random() * 30 + 50),
            temperature: (Math.random() * 5 + 20).toFixed(1)
        });

        await createContentInstance(telemetry);
        await new Promise(r => setTimeout(r, 5000));
    }
}

main().catch(err => {
    console.error("❌ Error:", err.message);
    process.exit(1);
});
