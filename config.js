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

module.exports = {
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
    ams_pltf_endpoint,
    PORT,
    PATH,
    server_ip,
    server_ip_public,
    // Getters and setters for dynamic values
    getPlatformURL: () => platformURL,
    getCSEId: () => cse_id,
    getCSEName: () => cse_name,
    setPlatformURL: (url) => { platformURL = url; },
    setCSEId: (id) => { cse_id = id; },
    setCSEName: (name) => { cse_name = name; }
};
