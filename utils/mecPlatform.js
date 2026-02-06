const { sendMECRequest } = require('./httpClient');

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
 * @param {string} sandboxURL - Sandbox base URL
 * @param {string} sandbox_name - Sandbox name
 * @param {string} cse_name - CSE name to match
 * @param {string} nodeName - MEC node name (e.g., 'mep1')
 * @param {string} appId - Application ID
 * @param {string} appVersion - Application version
 * @returns {Promise<{platformURL: string, cse_id: string, cse_name: string, currentAppInstanceId: string, nodeName: string}>}
 */
async function initApp(sandboxURL, sandbox_name, cse_name, nodeName, appId, appVersion) {
    try {
        console.log(`Initializing ${appId} (version ${appVersion})`);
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
        const platformURL = transportInfo.endpoint.uris[0];
        console.log(`IoT platform URL: ${platformURL}`);

        // Extract CSE ID
        const cse_id = transportInfo.id;
        console.log(`CSE ID: ${cse_id}`);

        // Extract CSE name
        const extracted_cse_name = transportInfo.name;
        console.log(`CSE Name: ${extracted_cse_name}`);

        return {
            platformURL,
            cse_id,
            cse_name: extracted_cse_name,
            currentAppInstanceId,
            nodeName: selectedNodeName
        };

    } catch (error) {
        throw new Error(`Failed to initialize app: ${error.message}`);
    }
}

module.exports = {
    getAppInstances,
    getIotPlatformInfo,
    matchForTargetAppInstance,
    initApp
};
