const axios = require('axios');

async function testBackend() {
    const baseUrl = 'http://localhost:5000/api/ai/copilot';
    // Mock Token - assuming auth middleware might be skipped or we need to login First.
    // For now, let's try to hit the endpoints. If 401, we know server is up at least.

    console.log("0. Testing Root...");
    try {
        const res = await axios.get('http://localhost:5000/');
        console.log("Root Response:", res.status, res.data);
    } catch (e) {
        console.log("Root Error:", e.message);
    }

    console.log("1. Testing AI Chat...");
    try {
        const res = await axios.post(`${baseUrl}/query`, {
            text: "How to grow tomatoes?",
            district: "Guntur",
            state: "Andhra Pradesh"
        });
        console.log("AI Chat Response:", res.status);
    } catch (e) {
        console.log("AI Chat Error:", e.response ? e.response.status : e.message, e.response ? e.response.data : '');
    }

    console.log("\n2. Testing TTS...");
    try {
        const res = await axios.post(`${baseUrl}/tts`, {
            text: "Hello World"
        });
        console.log("TTS Response:", res.status);
    } catch (e) {
        console.log("TTS Error:", e.response ? e.response.status : e.message, e.response ? e.response.data : '');
    }
}

testBackend();
