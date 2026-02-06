const { makeOneM2MRequest } = require('./httpClient');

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
 * @param {string} notificationURL - URL for subscription notifications
 * @returns {Promise<void>}
 */
async function initOneM2MApp(
    _platformURL,
    _cse_name,
    _cse_id,
    _App_Name,
    _App_Id,
    _AE_ID,
    _containerName,
    _remote_cse_id,
    notificationURL
) {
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

        // Create subscription AFTER container exists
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

module.exports = {
    createAE,
    createContainer,
    retrieveContainer,
    createContentInstance,
    retrieveLatestData,
    createSubscription,
    deregisterAE,
    initOneM2MApp
};
