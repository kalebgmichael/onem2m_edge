// const express = require('express');
// const axios = require('axios');

// const app = express();
// const port = 3000;

// app.use(express.json());

// app.get('/api/status', (req, res) => {
//     try {
//         res.status(200).json({
//             status: "running",
//             service: "AIS Subscription API",
//             time: new Date().toISOString()
//         });
//     } catch (error) {
//         console.error("Status API error:", error);

//         res.status(500).json({
//             status: "error",
//             message: "Failed to retrieve service status",
//             error: error.message
//         });
//     }
// });


// app.post('/api/subscribe', async (req, res) => {
//     const MMSI_NO = req.query.MMSI_NO;

//     try {
//         console.log("Detected MMSI_NO:", MMSI_NO);

//         const baseUrl = "http://mobius:7579/Mobius/TEST_AE/TEST_CON";
//         const subscriptionEndpoint = MMSI_NO
//             ? `${baseUrl}/${MMSI_NO}`
//             : baseUrl;

//         const headers = {
//             'Content-Type': 'application/json;ty=23',
//             'accept': 'json',
//             'X-M2M-ORIGIN': 'Tester',
//             'X-M2M-RI': `${Date.now()}`
//         };

//         const requestBody = {
//             "m2m:sub": {
//                 "rn": "container_subscriptionn_api_gnss_new_02",
//                 "enc": { "net": [3] },
//                 "nu": ["http://ais-node-service:3000/api/rec_data"],
//                 "nct": 2
//             }
//         };

//         const response = await axios.post(subscriptionEndpoint, requestBody, { headers });

//         if (response.status === 201) {
//             res.send("Subscription successful!");
//         } else {
//             res.status(response.status).send(`Subscription failed. Status code: ${response.status}`);
//         }
//     } catch (error) {
//         if (error.response && error.response.status === 409) {
//             res.status(409).send("Subscription failed. Resource already exists.");
//         } else {
//             res.status(500).send(`Subscription failed. Error: ${error.message}`);
//         }
//     }
// });



// app.post("/api/rec_data", express.json(), (req, res) => {
//   console.log("\n==============================");
//   console.log(" NOTIFICATION FROM MOBIUS");
//   console.log(" Time:", new Date().toISOString());
//   console.log(" Headers:", req.headers);
//   console.log(" Body:", JSON.stringify(req.body, null, 2));
//   console.log("==============================\n");

//   res.status(200).json({ status: "OK" });
// });


// app.get("/api/mobius/cin", async (req, res) => {
//   try {
//     const mobiusResponse = await axios.get(
//       "http://mobius:7579/onem2m/TEST_AE/TEST_CON?fu=1&ty=4",
//       {
//         headers: {
//           "X-M2M-Origin": "superadmin",
//           "X-M2M-RI": "req-" + Date.now(),
//           "X-M2M-RVI": "3",
//           "Accept": "application/json"
//         },
//         timeout: 5000
//       }
//     );

//     res.status(200).json({
//       source: "mobius",
//       data: mobiusResponse.data
//     });

//   } catch (error) {
//     console.error("Mobius request failed:", error.message);

//     res.status(500).json({
//       error: "Failed to fetch CINs from Mobius",
//       details: error.response?.data || error.message
//     });
//   }
// });

// app.get("/api/mobius/latest", async (req, res) => {
//   console.log("\n==============================");
//   console.log(" REQUEST FROM POSTMAN");
//   console.log("Endpoint: /api/mobius/latest");
//   console.log("Time:", new Date().toISOString());

//   try {
//     console.log(" Calling Mobius CSE...");

//     const response = await axios.get(
//       "http://mobius:7579/onem2m/TEST_AE/TEST_CON/la",
//       {
//         headers: {
//           "X-M2M-Origin": "superadmin",
//           "X-M2M-RI": "latest-" + Date.now(),
//           "X-M2M-RVI": "3",
//           "Accept": "application/json"
//         }
//       }
//     );

//     console.log(" RESPONSE RECEIVED FROM MOBIUS");
//     console.log("Status:", response.status);

//     console.log(" RESPONSE BODY:");
//     console.dir(response.data, { depth: null });

//     console.log("==============================\n");

//     // send same response back to Postman
//     return res.status(200).json(response.data);

//   } catch (err) {
//     console.error("ERROR CALLING MOBIUS");

//     if (err.response) {
//       console.error("Status:", err.response.status);
//       console.error("Mobius error body:");
//       console.dir(err.response.data, { depth: null });
//     } else {
//       console.error("Error:", err.message);
//     }


//     return res.status(500).json({
//       error: "Failed to get latest CIN",
//       details: err.response?.data || err.message
//     });
//   }
// });


// app.listen(port, () => {
//     console.log(`Server running at http://localhost:${port}`);
// });
// server.js
const { makeOneM2MRequest } = require('./utils/onem2mUtils');

async function createAE() {
    const url = 'https://mec-platform.etsi.org/sbxvzrh6or/mep1/meep-acme-mn-cse';
    const payload = {
        "m2m:ae": {
            "rn": "SmartCar",
            "api": "N-Smart_Car_Application",
            "rr": true,
            "lbl": ["Type/SmartCar", "Category/Vehicle"],
            "srv": ["5"],
            "at": ["/laboai-id-in"]
        }
    };
    try {
        const resp = await makeOneM2MRequest('POST', url, payload, 2, 'CSmartCar');
        console.log('AE created:', resp.status);
    } catch (err) {
        console.error('Error creating AE:', err.message);
    }
}

createAE();





