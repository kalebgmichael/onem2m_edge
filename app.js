const config = require('./config');
const { initApp } = require('./utils/mecPlatform');
const { 
    initOneM2MApp, 
    createContentInstance, 
    retrieveLatestData, 
    deregisterAE 
} = require('./utils/oneM2M');
const { startNotificationServer } = require('./utils/notificationServer');

// Helper function to sleep
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Example usage
async function main() {
    try {
        // Initialize app and fetch CSE details from MEC platform
        const mecConfig = await initApp(
            config.sandboxURL,
            config.sandbox_name,
            config.cse_name,
            config.ams_pltf,
            config.App_Id,
            config.appVersion
        );

        console.log('\n✓ App initialized with MEC platform details');
        console.log(`Platform URL: ${mecConfig.platformURL}`);
        console.log(`CSE ID: ${mecConfig.cse_id}`);
        console.log(`CSE Name: ${mecConfig.cse_name}`);

        // Update config with retrieved values
        config.setPlatformURL(mecConfig.platformURL);
        config.setCSEId(mecConfig.cse_id);
        config.setCSEName(mecConfig.cse_name);

        // Start notification server
        startNotificationServer(config.PORT, config.PATH, config.server_ip);

        // Initialize oneM2M application (creates AE and Container)
        const notificationURL = `${config.server_ip_public}${config.PATH}`;
        await initOneM2MApp(
            mecConfig.platformURL,
            mecConfig.cse_name,
            mecConfig.cse_id,
            config.App_Name,
            config.App_Id,
            config.AE_ID,
            config.containerName,
            config.remote_cse_id,
            notificationURL
        );

        console.log('\n✓ oneM2M application initialized successfully');

        // Example telemetry data arrays (like in Go main.go)
        const speed = [60, 62, 58, 65, 68];
        const temperature = [25.5, 26.0, 24.8, 25.2, 25.9];
        const fuel = [75, 74, 73, 72, 71];

        // Random selection helper
        const getRandomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];

        // Send telemetry data in a loop
        console.log('\n📡 Starting telemetry data transmission...\n');

        while (true) {
            const telemetryData = JSON.stringify({
                temperature: getRandomElement(temperature),
                speed: getRandomElement(speed),
                fuel: getRandomElement(fuel)
            });

            try {
                // Create content instance with telemetry data
                await createContentInstance(
                    mecConfig.platformURL,
                    mecConfig.cse_name,
                    config.App_Name,
                    config.AE_ID,
                    config.containerName,
                    config.remote_cse_id,
                    telemetryData
                );

                // After successful create, immediately retrieve latest content instance
                try {
                    const latest = await retrieveLatestData(
                        mecConfig.platformURL,
                        mecConfig.cse_name,
                        config.App_Name,
                        config.AE_ID,
                        config.containerName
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

    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

// Handle graceful shutdown
async function handleShutdown(signal) {
    console.log(`\nReceived ${signal} signal...`);

    try {
        // Retrieve latest data before shutdown
        const latest = await retrieveLatestData(
            config.getPlatformURL(),
            config.getCSEName(),
            config.App_Name,
            config.AE_ID,
            config.containerName
        );
        console.log(`Latest data: ${latest}`);
    } catch (error) {
        console.log(`Failed to retrieve latest data: ${error.message}`);
    }

    try {
        // Deregister AE
        await deregisterAE(
            config.getPlatformURL(),
            config.getCSEName(),
            config.getCSEId(),
            config.App_Name,
            config.AE_ID
        );
    } catch (error) {
        console.log(`Failed to deregister AE: ${error.message}`);
    }

    console.log('Exiting...');
    process.exit(0);
}

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

// Run main if this file is executed directly
if (require.main === module) {
    main();
}

module.exports = {
    main
};
