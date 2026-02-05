const axios = require('axios');
const https = require('https');

/**
 * Sends a oneM2M HTTP request
 */
async function makeOneM2MRequest(method, url, body, ty, originator) {
    const auth = Buffer.from('CAdmin:ikram123').toString('base64');

    const headers = {
        'X-M2M-Origin': originator,
        'X-M2M-RI': cryptoRandomId(),
        'X-M2M-RVI': '5',
        'Accept': 'application/json',
        'Authorization': `Basic ${auth}`,
    };

    if (method === 'POST') {
        headers['Content-Type'] = `application/json;ty=${ty}`;
    }

    const agent = new https.Agent({ rejectUnauthorized: false });

    try {
        const response = await axios({
            method,
            url,
            headers,
            data: typeof body === 'string' ? body : JSON.stringify(body),
            httpsAgent: agent,
            timeout: 10000,
        });
        return response;
    } catch (err) {
        if (err.response) {
            throw new Error(`Request failed: status ${err.response.status}, body: ${JSON.stringify(err.response.data)}`);
        } else {
            throw new Error(`Request error: ${err.message}`);
        }
    }
}

function cryptoRandomId() {
    return [...Array(8)].map(() => Math.floor(Math.random() * 16).toString(16)).join('') + '-' +
           [...Array(4)].map(() => Math.floor(Math.random() * 16).toString(16)).join('') + '-' +
           [...Array(4)].map(() => Math.floor(Math.random() * 16).toString(16)).join('') + '-' +
           [...Array(4)].map(() => Math.floor(Math.random() * 16).toString(16)).join('') + '-' +
           [...Array(12)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

module.exports = { makeOneM2MRequest };
