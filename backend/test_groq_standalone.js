require('dotenv').config();
const Groq = require("groq-sdk");

async function testGroq() {
    console.log("Testing Groq Vision API...");
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        console.error("Error: GROQ_API_KEY is missing in .env");
        return;
    }
    console.log("API Key found ending in:", apiKey.slice(-4));

    const groq = new Groq({ apiKey: apiKey });

    // 1x1 pixel white dot base64
    const base64Image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
    const prompt = `Analyze this agricultural crop image. Identify the crop and any disease. Return JSON with cropName, diseaseName, severity, confidence.`;

    try {
        console.log("Listing available models...");
        const list = await groq.models.list();
        const models = list.data.map(m => m.id).filter(id => id.includes('llama'));
        console.log("Available Llama Models:", JSON.stringify(models, null, 2));
        return;

        /*
        const chatCompletion = await groq.chat.completions.create({ ... }); 
        */
    } catch (error) {
        console.error("Groq Check Failed:", error.message);
    }
}

testGroq();
