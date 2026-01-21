const http = require('http');

const data = JSON.stringify({
    text: "schemes for rice in punjab",
    district: "Punjab",
    crop: "Rice"
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/ai/copilot/query',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    let body = '';
    res.on('data', (chunk) => body += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(body);
            // Check if success
            if (json.data && json.data.debug) {
                console.log("DEBUG INFO:", JSON.stringify(json.data.debug, null, 2));
            } else if (json.data && json.data.answer) {
                console.log("ANSWER:", json.data.answer);
                // If fallback AI, it might be in json.data.debug too?
                // My code puts debug in aiResponse.debug.
                // AI response is in json.data (formatResponse puts the payload in data).
                // So json.data.debug should exist if I injected it.
            } else {
                console.log("FULL RESP:", JSON.stringify(json, null, 2));
            }

            console.log("Intent:", json.data ? json.data.intent : "N/A");

        } catch (e) {
            console.error("Error parsing JSON:", e.message);
            console.log("Raw Body:", body);
        }
    });
});

req.on('error', (error) => {
    console.error("Req Error:", error);
});

req.write(data);
req.end();
