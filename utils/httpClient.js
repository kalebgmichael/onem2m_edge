const https = require('https');
const http = require('http');
const { v4: uuidv4 } = require('uuid');

/**
 * SendMECRequest - Sends a generic MEC platform HTTP request
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
 * @param {string} url - Request URL
 * @param {object|null} payload - Request payload (null for GET requests)
 * @returns {Promise<{statusCode: number, body: string, headers: object}>}
 */
function sendMECRequest(method, url, payload = null) {
    return new Promise((resolve, reject) => {
        // Parse URL to determine if HTTP or HTTPS
        const urlObj = new URL(url);
        const isHttps = urlObj.protocol === 'https:';
        const client = isHttps ? https : http;

        // Prepare headers
        const headers = {
            'Accept': 'application/json',
            'User-Agent': 'Node-http-client/1.1'
        };

        let bodyString = '';

        // Handle payload for non-GET requests
        if (method !== 'GET' && payload !== null) {
            bodyString = JSON.stringify(payload);
            headers['Content-Type'] = 'application/json';
            headers['Content-Length'] = Buffer.byteLength(bodyString);
            console.log('Request body:', bodyString);
        }

        // Configure request options
        const options = {
            method: method,
            headers: headers,
            rejectUnauthorized: false // Equivalent to InsecureSkipVerify in Go
        };

        const req = client.request(url, options, (res) => {
            let responseBody = '';

            res.on('data', (chunk) => {
                responseBody += chunk;
            });

            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    body: responseBody,
                    headers: res.headers
                });
            });
        });

        req.on('error', (error) => {
            reject(new Error(`Failed to send request: ${error.message}`));
        });

        // Set timeout (10 seconds like in Go)
        req.setTimeout(10000, () => {
            req.destroy();
            reject(new Error('Request timeout'));
        });

        // Write body if present
        if (bodyString) {
            req.write(bodyString);
        }

        req.end();
    });
}

/**
 * MakeOneM2MRequest - Creates and sends a oneM2M HTTP request
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
 * @param {string} url - Request URL
 * @param {string} body - Request body (empty string for GET requests)
 * @param {number} ty - oneM2M resource type (2 for AE, 3 for Container, 4 for ContentInstance)
 * @param {string} originator - oneM2M originator (defaults to AE_ID)
 * @returns {Promise<{statusCode: number, body: string, headers: object}>}
 */
function makeOneM2MRequest(method, url, body = '', ty = null, originator = 'CSmartCar') {
    return new Promise((resolve, reject) => {
        const reqID = uuidv4();

        // Parse URL to determine if HTTP or HTTPS
        const urlObj = new URL(url);
        const isHttps = urlObj.protocol === 'https:';
        const client = isHttps ? https : http;

        // Prepare headers
        const headers = {
            'X-M2M-Origin': originator,
            'X-M2M-RI': reqID,
            'X-M2M-RVI': '5',
            'Accept': 'application/json',
            'Authorization': 'Basic ' + Buffer.from('CAdmin:ikram123').toString('base64')
        };

        // Add Content-Type for POST requests
        if (method === 'POST' && ty !== null) {
            headers['Content-Type'] = `application/json;ty=${ty}`;
        }

        // Add Content-Length for requests with body
        if (body) {
            headers['Content-Length'] = Buffer.byteLength(body);
        }

        // Configure request options
        const options = {
            method: method,
            headers: headers,
            rejectUnauthorized: false // Equivalent to InsecureSkipVerify in Go
        };

        const req = client.request(url, options, (res) => {
            let responseBody = '';

            res.on('data', (chunk) => {
                responseBody += chunk;
            });

            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    body: responseBody,
                    headers: res.headers
                });
            });
        });

        req.on('error', (error) => {
            reject(new Error(`Failed to send request: ${error.message}`));
        });

        // Set timeout (10 seconds like in Go)
        req.setTimeout(10000, () => {
            req.destroy();
            reject(new Error('Request timeout'));
        });

        // Write body if present
        if (body) {
            req.write(body);
        }

        req.end();
    });
}

module.exports = {
    sendMECRequest,
    makeOneM2MRequest
};
