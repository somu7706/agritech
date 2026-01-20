const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

async function listModels() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // There is no direct ListModels method in the high-level SDK helper, 
    // but we can try to hit the specific model directly or just test alternates.
    // Actually, usually it's hard to list via this SDK without using the model manager, 
    // which might not be exposed easily.

    // Instead, let's brute-force test common model names.
    const modelsToTest = [
        "gemini-2.5-flash"
        "gemini-1.5-flash",
        "gemini-1.5-flash-001",
        "gemini-1.5-flash-8b",
        "gemini-1.5-pro",
        "gemini-1.5-pro-001",
        "gemini-pro",
        "gemini-pro-vision"
    ];

    console.log("Testing Model Availability for Key: " + process.env.GEMINI_API_KEY.substring(0, 10) + "...");

    for (const modelName of modelsToTest) {
        process.stdout.write(`Checking ${modelName}... `);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            // Minimal token generation
            await model.generateContent("Hi");
            console.log("✅ AVAILABLE");
        } catch (e) {
            if (e.message.includes("404")) {
                console.log("❌ NOT FOUND (404)");
            } else if (e.message.includes("403")) {
                console.log("⛔ PERMISSION DENIED (403)");
            } else {
                console.log(`⚠️ ERROR: ${e.message.substring(0, 50)}...`);
            }
        }
    }
}

listModels();
