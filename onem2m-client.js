const https = require('https');
const http = require('http');
const { v4: uuidv4 } = require('uuid');

// MN-CSE platform details (from main.go)
let platformURL = "https://mec-platform.etsi.org/sbxvzrh6or/mep1/meep-acme-mn-cse";
const sandboxURL = "https://mec-platform.etsi.org"; // Site that hosts MEC Sandbox
let cse_id = "";             // CSE Structured ID
let cse_name = "mep-cse-mn"; // CSE Name (for some API calls)
const AE_ID = "CSmartCar";     // Application Entity ID
const App_Name = "SmartCar";   // Application Resource Name
const App_Id = "N-Smart_Car_Application";
const appVersion = "1.0.0";
const containerName = "SmartCarContainer";
const remote_cse_id = "/laboai-id-in";

// MEC platform details
const sandbox_name = "sbxvzrh6or"; // Namespace allocated to the user upon login
const DeviceId = "10.100.0.1";     // This is the IP of UE moving on map in Sandbox
const ams_pltf = "mep1";

// Endpoints for receiving notifications from MEC platform
const server_port = "5000"; // Port to listen on for notifications
const ams_notification_endpoint = "/ams/notify";
const ams_pltf_endpoint = "/notifications";  

// Notification Settings (Matching your Go App)
const PORT = 5000;
const PATH = "/notifications";
const server_ip = "0.0.0.0"; // Local bind
const server_ip_public = "https://massroc.labtlclivorno.it";// IP address to listen on for notifications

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
 * GetAppInstances - Get MEC APP instances
 * @param {string} url - MEC platform URL for applications
 * @returns {Promise<Array>} Array of AppInstanceID objects
 */
async function getAppInstances(url) {
    try {
        const resp = await sendMECRequest('GET', url, null);

        if (resp.statusCode !== 200) {
            throw new Error(`Failed to get MEC App Instance ID: received status code ${resp.statusCode}`);
        }

        const allAppInstances = JSON.parse(resp.body);
        return allAppInstances;
    } catch (error) {
        throw new Error(`Failed to get MEC app instances: ${error.message}`);
    }
}

/**
 * GetIotPlatformInfo - Fetch IoT platform information
 * @param {string} url - IoT platform info URL
 * @returns {Promise<Array<Object>>} Array of platform info objects
 */
async function getIotPlatformInfo(url) {
    try {
        const resp = await sendMECRequest('GET', url, null);

        if (resp.statusCode !== 200) {
            throw new Error(`Failed to get IoT platform info: received status code ${resp.statusCode}`);
        }

        const platformInfo = JSON.parse(resp.body);
        return platformInfo;
    } catch (error) {
        throw new Error(`Failed to get IoT platform info: ${error.message}`);
    }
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
function makeOneM2MRequest(method, url, body = '', ty = null, originator = AE_ID) {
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

/**
 * CreateAE - Creates an Application Entity on the oneM2M platform
 * @param {string} _platformURL - Platform URL
 * @param {string} _cse_name - CSE name
 * @param {string} _cse_id - CSE ID
 * @param {string} _App_Name - Application name
 * @param {string} _App_Id - Application ID
 * @param {string} _AE_ID - Application Entity ID
 * @param {string} _remote_cse_id - Remote CSE ID
 * @returns {Promise<void>}
 */
async function createAE(_platformURL, _cse_name, _cse_id, _App_Name, _App_Id, _AE_ID, _remote_cse_id) {
    console.log('Creating Application Entity (AE)...');

    const reqBody = JSON.stringify({
        "m2m:ae": {
            "rn": _App_Name,
            "api": _App_Id,
            "rr": true,
            "lbl": ["Type/SmartCar", "Category/Vehicle"],
            "srv": ["5"],
            "at": [_remote_cse_id]
        }
    });

    const url = `${_platformURL}/~${_cse_id}/${_cse_name}`;
    console.log('url (Create AE):', url);

    try {
        const resp = await makeOneM2MRequest('POST', url, reqBody, 2, _AE_ID);

        if (resp.statusCode === 201) {
            console.log('✓ Application Entity (AE) created successfully');
            return;
        } else if (resp.statusCode === 409 || resp.statusCode === 403) {
            console.log('⚠ AE already exists');
            return;
        } else {
            throw new Error(`Failed to create AE: status ${resp.statusCode}, body: ${resp.body}`);
        }
    } catch (error) {
        throw new Error(`Error creating AE: ${error.message}`);
    }
}

/**
 * CreateContainer - Creates a container under the AE
 * @param {string} _platformURL - Platform URL
 * @param {string} _cse_name - CSE name
 * @param {string} _cse_id - CSE ID
 * @param {string} _App_Name - Application name
 * @param {string} _AE_ID - Application Entity ID
 * @param {string} _containerName - Container name
 * @param {string} _remote_cse_id - Remote CSE ID
 * @returns {Promise<void>}
 */
async function createContainer(_platformURL, _cse_name, _cse_id, _App_Name, _AE_ID, _containerName, _remote_cse_id) {
    console.log('Creating Container...');

    const reqBody = JSON.stringify({
        "m2m:cnt": {
            "rn": _containerName,
            "mni": 10,
            "at": [_remote_cse_id],
            "lbl": ["Data/Telemetry"],
            "aa": ["lbl"]
        }
    });

    const url = `${_platformURL}/~/${_cse_id}/${_cse_name}/${_App_Name}`;
    console.log('url (Create Container):', url);

    try {
        const resp = await makeOneM2MRequest('POST', url, reqBody, 3, _AE_ID);

        if (resp.statusCode === 201) {
            console.log('✓ Container created successfully');
            return;
        } else if (resp.statusCode === 409) {
            console.log('⚠ Container already exists');
            return;
        } else {
            throw new Error(`Failed to create container: status ${resp.statusCode}, body: ${resp.body}`);
        }
    } catch (error) {
        throw new Error(`Error creating container: ${error.message}`);
    }
}

/**
 * RetrieveContainer - Verifies that the container exists
 * @param {string} _platformURL - Platform URL
 * @param {string} _cse_name - CSE name
 * @param {string} _cse_id - CSE ID
 * @param {string} _App_Name - Application name
 * @param {string} _AE_ID - Application Entity ID
 * @param {string} _containerName - Container name
 * @returns {Promise<void>}
 */
async function retrieveContainer(_platformURL, _cse_name, _cse_id, _App_Name, _AE_ID, _containerName) {
    console.log('Verifying Container...');

    const url = `${_platformURL}/~/${_cse_id}/${_cse_name}/${_App_Name}/${_containerName}`;

    try {
        const resp = await makeOneM2MRequest('GET', url, '', 0, _AE_ID);

        if (resp.statusCode === 200) {
            console.log('✓ Container verified successfully');
            return;
        } else {
            throw new Error(`Failed to verify container: status ${resp.statusCode}`);
        }
    } catch (error) {
        throw new Error(`Error verifying container: ${error.message}`);
    }
}

/**
 * CreateContentInstance - Creates a ContentInstance (data) in the container
 * @param {string} _platformURL - Platform URL
 * @param {string} _cse_name - CSE name
 * @param {string} _App_Name - Application name
 * @param {string} _AE_ID - Application Entity ID
 * @param {string} _containerName - Container name
 * @param {string} _remote_cse_id - Remote CSE ID
 * @param {string} data - Telemetry data to store
 * @returns {Promise<void>}
 */
async function createContentInstance(_platformURL, _cse_name, _App_Name, _AE_ID, _containerName, _remote_cse_id, data) {
    console.log(`Creating ContentInstance with data: ${data}`);

    // Escape JSON quotes in the content field
    const escapedData = data.replace(/"/g, '\\"');

    const reqBody = JSON.stringify({
        "m2m:cin": {
            "con": escapedData,
            "lbl": ["telemetry"],
            "at": [_remote_cse_id],
            "aa": ["lbl", "con"]
        }
    });

    const url = `${_platformURL}/${_cse_name}/${_App_Name}/${_containerName}`;

    try {
        const resp = await makeOneM2MRequest('POST', url, reqBody, 4, _AE_ID);

        if (resp.statusCode === 201) {
            console.log('✓ ContentInstance created successfully');
            return;
        } else {
            throw new Error(`Failed to create content instance: status ${resp.statusCode}, body: ${resp.body}`);
        }
    } catch (error) {
        throw new Error(`Error creating content instance: ${error.message}`);
    }
}

/**
 * RetrieveLatestData - Retrieves the latest ContentInstance from the container
 * @param {string} _platformURL - Platform URL
 * @param {string} _cse_name - CSE name
 * @param {string} _App_Name - Application name
 * @param {string} _AE_ID - Application Entity ID
 * @param {string} _containerName - Container name
 * @returns {Promise<string>} Latest content instance data
 */
async function retrieveLatestData(_platformURL, _cse_name, _App_Name, _AE_ID, _containerName) {
    // Use 'la' (latest) to get the most recent ContentInstance
    const url = `${_platformURL}/${_cse_name}/${_App_Name}/${_containerName}/la`;

    try {
        const resp = await makeOneM2MRequest('GET', url, '', 0, _AE_ID);

        if (resp.statusCode === 200) {
            console.log('✓ Latest data retrieved successfully');
            return resp.body;
        } else {
            throw new Error(`Failed to retrieve data: status ${resp.statusCode}`);
        }
    } catch (error) {
        throw new Error(`Error retrieving data: ${error.message}`);
    }
}
/**
 * CreateSubscription - creates a oneM2M subscription under a container
 * Node.js equivalent of the provided Go code
 */
async function createSubscription(
    _platformURL,
    _cse_name,
    _App_Name,
    _containerName,
    notificationEndpoint
) {
    console.log('Creating Subscription...');

    const reqBody = JSON.stringify({
        "m2m:sub": {
            "rn": "DataSyncSub",
            "nu": [notificationEndpoint],
            "nct": 1,
            "enc": {
                "net": [3] // Notify on ContentInstance creation
            }
        }
    });

    // IMPORTANT: subscription is created UNDER the container
    const url = `${_platformURL}/${_cse_name}/${_App_Name}/${_containerName}`;
    console.log('url (Create Subscription):', url);

    try {
        const resp = await makeOneM2MRequest(
            'POST',
            url,
            reqBody,
            23,        // ty = 23 (subscription)
            'CAdmin'   // same as Go code
        );

        if (resp.statusCode === 201) {
            console.log('✓ Subscription created successfully');
        } else if (resp.statusCode === 409) {
            console.log('⚠ Subscription already exists');
        } else {
            throw new Error(`Subscription failed: ${resp.statusCode}, body: ${resp.body}`);
        }
    } catch (error) {
        throw new Error(`Error creating subscription: ${error.message}`);
    }
}

/**
 * oneM2M Notification Server
 * Receives notifications from subscriptions
 */
/**
 * oneM2M Notification Server
 * Receives notifications from subscriptions
 */
/**
 * oneM2M Notification Server
 * Receives notifications from subscriptions
 */
function startNotificationServer() {
    http.createServer((req, res) => {
        if (req.method === "POST" && req.url === PATH) {
            let body = "";
            req.on("data", chunk => body += chunk);
            req.on("end", () => {
                try {
                    const payload = JSON.parse(body);
                    console.log("RECEIVED NOTIFICATION:", JSON.stringify(payload, null, 2));
                } catch (e) {
                    console.error("Error parsing notification");
                }
                res.writeHead(204);
                res.end();
            });
        } else {
            res.writeHead(404);
            res.end();
        }
    }).listen(PORT, server_ip, () => {
        console.log(`Listener active on http://0.0.0.0:${PORT}${PATH}`);
    });
}


/**
 * DeregisterAE - Deletes the Application Entity from the platform
 * @param {string} _platformURL - Platform URL
 * @param {string} _cse_name - CSE name
 * @param {string} _cse_id - CSE ID
 * @param {string} _App_Name - Application name
 * @param {string} _AE_ID - Application Entity ID
 * @returns {Promise<void>}
 */
async function deregisterAE(_platformURL, _cse_name, _cse_id, _App_Name, _AE_ID) {
    console.log('Deregistering Application Entity (AE)...');

    const url = `${_platformURL}/~${_cse_id}/${_cse_name}/${_App_Name}`;

    try {
        const resp = await makeOneM2MRequest('DELETE', url, '', 0, _AE_ID);

        if (resp.statusCode === 200 || resp.statusCode === 204) {
            console.log('✓ Application Entity deregistered successfully');
            return;
        } else if (resp.statusCode === 404) {
            console.log('⚠ AE not found (already deleted)');
            return;
        } else {
            throw new Error(`Failed to deregister AE: status ${resp.statusCode}, body: ${resp.body}`);
        }
    } catch (error) {
        throw new Error(`Error deregistering AE: ${error.message}`);
    }
}

/**
 * InitOneM2MApp - Initialize oneM2M application
 * This creates AE, Container, and verifies the setup
 * @param {string} _platformURL - Platform URL
 * @param {string} _cse_name - CSE name
 * @param {string} _cse_id - CSE ID
 * @param {string} _App_Name - Application name
 * @param {string} _App_Id - Application ID
 * @param {string} _AE_ID - Application Entity ID
 * @param {string} _containerName - Container name
 * @param {string} _remote_cse_id - Remote CSE ID
 * @returns {Promise<void>}
 */
async function initOneM2MApp(_platformURL, _cse_name, _cse_id, _App_Name, _App_Id, _AE_ID, _containerName, _remote_cse_id) {
    console.log(`Initializing oneM2M application: ${_App_Name}`);
    console.log(`Connecting to MN-CSE: ${_platformURL}`);

    try {
        // Create Application Entity
        await createAE(_platformURL, _cse_name, _cse_id, _App_Name, _App_Id, _AE_ID, _remote_cse_id);

        // Wait briefly to ensure AE is registered (like in Go code)
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Create Container
        await createContainer(_platformURL, _cse_name, _cse_id, _App_Name, _AE_ID, _containerName, _remote_cse_id);

        // Verify container
        try {
            await retrieveContainer(_platformURL, _cse_name, _cse_id, _App_Name, _AE_ID, _containerName);
        } catch (error) {
            console.log(`Warning: Could not verify container: ${error.message}`);
        }
        startNotificationServer();
        // Create subscription AFTER container exists
        const notificationURL = "https://massroc.labtlclivorno.it/notifications";

        await createSubscription(
            _platformURL,
            _cse_name,
            _App_Name,
            _containerName,
            notificationURL
        );


        console.log('✓ Application initialized successfully');

    } catch (error) {
        throw new Error(`Failed to initialize oneM2M application: ${error.message}`);
    }
}

/**
 * MatchForTargetAppInstance - Find matching app instances
 * Matches app instances by exact name match with the target CSE name
 * @param {Array} allAppInstances - All app instances
 * @param {string} targetName - Target CSE name to match (e.g., "mep-cse-mn")
 * @returns {Array} Matching app instances
 */
function matchForTargetAppInstance(allAppInstances, targetName) {
    // Match instances by exact name match
    const matchingInstances = allAppInstances.filter(instance => {
        // Check if the instance name matches the target name
        return instance.name && instance.name === targetName;
    });

    console.log(`Found ${matchingInstances.length} instances matching "${targetName}"`);
    if (matchingInstances.length > 0) {
        console.log('Matching instances:', JSON.stringify(matchingInstances, null, 2));
    }

    return matchingInstances;
}

/**
 * InitApp - Initialize the application and fetch CSE details from MEC platform
 * This mirrors the initApp() function from main.go
 * @param {string} nodeName - MEC node name (e.g., 'mep1')
 * @returns {Promise<{platformURL: string, cse_id: string, cse_name: string}>}
 */
async function initApp(nodeName = ams_pltf) {
    try {
        console.log(`Initializing ${App_Id} (version ${appVersion})`);
        console.log('Obtaining MEC App Instance ID of mn-cse');

        // Step 1: Get all MEC App Instances
        const url = `${sandboxURL}/${sandbox_name}/sandbox-ctrl/v1/applications`;
        console.log('Fetching MEC App Instances from:', url);

        const allAppInstances = await getAppInstances(url);
        console.log(`Total MEC App Instances retrieved: ${allAppInstances.length}`);
        console.log('MEC App Instances:', JSON.stringify(allAppInstances, null, 2));

        // Step 2: Match for target app instance (mep-cse-mn)
        const matchingAppInstances = matchForTargetAppInstance(allAppInstances, cse_name);
        console.log(`Matching App Instances: ${matchingAppInstances.length}`);

        if (matchingAppInstances.length === 0) {
            throw new Error(`No matching app instances found for ${cse_name}`);
        }

        // Step 3: Select the instance on the desired node (nodeName)
        // If there are multiple matches, prefer the one on the specified nodeName
        let selectedInstance = matchingAppInstances.find(instance => instance.nodeName === nodeName);

        // If not found on specified node, use the first matching instance
        if (!selectedInstance) {
            console.log(`No instance found on node ${nodeName}, using first available match`);
            selectedInstance = matchingAppInstances[0];
        }

        const currentAppInstanceId = selectedInstance.id;
        const selectedNodeName = selectedInstance.nodeName;
        console.log(`Selected App Instance ID: ${currentAppInstanceId}`);
        console.log(`Selected Node: ${selectedNodeName}`);

        // Step 4: Fetch IoT platform information from the selected node
        console.log('Fetching IoT platform information from MEC...');
        const iot_url = `${sandboxURL}/${sandbox_name}/${selectedNodeName}/iots/v1/registered_iot_platforms`;
        console.log('IoT Platform Info URL:', iot_url);

        const iot_platforms = await getIotPlatformInfo(iot_url);
        console.log('IoT Platforms:', JSON.stringify(iot_platforms, null, 2));

        // Step 5: Extract platform URL, CSE ID, and CSE name
        if (!iot_platforms || iot_platforms.length === 0) {
            throw new Error('No IoT platforms found');
        }

        const customServicesTransportInfo = iot_platforms[0].customServicesTransportInfo;
        if (!customServicesTransportInfo || customServicesTransportInfo.length === 0) {
            throw new Error('No customServicesTransportInfo found');
        }

        const transportInfo = customServicesTransportInfo[0];

        // Extract platform URL
        platformURL = transportInfo.endpoint.uris[0];
        console.log(`IoT platform URL: ${platformURL}`);

        // Extract CSE ID
        cse_id = transportInfo.id;
        console.log(`CSE ID: ${cse_id}`);

        // Extract CSE name
        cse_name = transportInfo.name;
        console.log(`CSE Name: ${cse_name}`);

        return {
            platformURL,
            cse_id,
            cse_name,
            currentAppInstanceId,
            nodeName: selectedNodeName
        };

    } catch (error) {
        throw new Error(`Failed to initialize app: ${error.message}`);
    }
}

// Helper function to sleep
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Example usage
async function main() {
    try {
        // Initialize app and fetch CSE details from MEC platform
        const config = await initApp();
        console.log('\n✓ App initialized with MEC platform details');
        console.log(`Platform URL: ${config.platformURL}`);
        console.log(`CSE ID: ${config.cse_id}`);
        console.log(`CSE Name: ${config.cse_name}`);

        // Initialize oneM2M application (creates AE and Container)
        await initOneM2MApp(
            config.platformURL,
            config.cse_name,
            config.cse_id,
            App_Name,
            App_Id,
            AE_ID,
            containerName,
            remote_cse_id
        );

        console.log('\n✓ oneM2M application initialized successfully');


        // Example telemetry data arrays (like in Go main.go)
        const speed = [60, 62, 58, 65, 68];
        const temperature = [25.5, 26.0, 24.8, 25.2, 25.9];
        const fuel = [75, 74, 73, 72, 71];

        // Random selection helper
        const getRandomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];

        // Send telemetry data in a loop
        console.log('\nStarting telemetry data transmission...\n');

        while (true) {
            const telemetryData = JSON.stringify({
                temperature: getRandomElement(temperature),
                speed: getRandomElement(speed),
                fuel: getRandomElement(fuel)
            });

            try {
                // Create content instance with telemetry data
                await createContentInstance(
                    config.platformURL,
                    config.cse_name,
                    App_Name,
                    AE_ID,
                    containerName,
                    remote_cse_id,
                    telemetryData
                );

                // After successful create, immediately retrieve latest content instance
                try {
                    const latest = await retrieveLatestData(
                        config.platformURL,
                        config.cse_name,
                        App_Name,
                        AE_ID,
                        containerName
                    );
                    console.log(`Retrieved latest content instance: ${latest}`);
                } catch (error) {
                    console.log(`Failed to retrieve latest content instance: ${error.message}`);
                }

            } catch (error) {
                console.log(`Failed to send telemetry: ${error.message}`);
            }

            // Wait 5 seconds before next transmission (like in Go code)
            await sleep(5000);
        }
        // Start oneM2M notification listener



    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\nReceived shutdown signal...');

    try {
        // Retrieve latest data before shutdown
        const latest = await retrieveLatestData(platformURL, cse_name, App_Name, AE_ID, containerName);
        console.log(`Latest data: ${latest}`);
    } catch (error) {
        console.log(`Failed to retrieve latest data: ${error.message}`);
    }

    try {
        // Deregister AE
        await deregisterAE(platformURL, cse_name, cse_id, App_Name, AE_ID);
    } catch (error) {
        console.log(`Failed to deregister AE: ${error.message}`);
    }

    console.log('Exiting...');
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\nReceived termination signal...');

    try {
        await deregisterAE(platformURL, cse_name, cse_id, App_Name, AE_ID);
    } catch (error) {
        console.log(`Failed to deregister AE: ${error.message}`);
    }

    console.log('Exiting...');
    process.exit(0);
});

// Export functions for use in other modules
module.exports = {
    makeOneM2MRequest,
    createAE,
    createContainer,
    retrieveContainer,
    createContentInstance,
    retrieveLatestData,
    deregisterAE,
    initOneM2MApp,
    sendMECRequest,
    getAppInstances,
    getIotPlatformInfo,
    matchForTargetAppInstance,
    initApp,
    // Export configuration variables
    config: {
        sandboxURL,
        cse_id,
        cse_name,
        AE_ID,
        App_Name,
        App_Id,
        appVersion,
        containerName,
        remote_cse_id,
        sandbox_name,
        DeviceId,
        ams_pltf,
        server_port,
        ams_notification_endpoint,
        server_ip
    },
    // Export getters for dynamic values
    getPlatformURL: () => platformURL,
    getCSEId: () => cse_id,
    getCSEName: () => cse_name
};

// Run main if this file is executed directl
if (require.main === module) {
    main();
}
