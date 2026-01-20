const { GoogleGenerativeAI } = require("@google/generative-ai");

async function testGemini() {
    const apiKey = "AIzaSyByhep7AOjBggYSrurpeSDTPa8tzKKwS6Y";
    console.log("Testing Gemini API...");
    const genAI = new GoogleGenerativeAI(apiKey);
    const models = ["gemini-2.5-flash", "gemini-2.5-flash-latest"];

    for (const modelName of models) {
        console.log(`\nTrying model: ${modelName}`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hi");
            console.log(`SUCCESS with ${modelName}! Response:`, result.response.text());
            return; // Exit on first success
        } catch (error) {
            console.error(`FAILED ${modelName}: ${error.statusText || error.message}`);
        }
    }
}

testGemini();
