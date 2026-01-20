require('dotenv').config();
const Groq = require('groq-sdk');

async function testGroq() {
    console.log("Testing Groq Key...");
    if (!process.env.GROQ_API_KEY) {
        console.error("❌ GROQ_API_KEY is missing in .env");
        return;
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    try {
        console.log("Sending request to Groq (llama-3.3-70b-versatile)...");
        const chatCompletion = await groq.chat.completions.create({
            messages: [
                {
                    role: "user",
                    content: "Hello! Are you online? Reply with a short 'Yes, I am Groq!'",
                },
            ],
            model: "llama-3.3-70b-versatile",
        });

        console.log("✅ SUCCESS!");
        console.log("Response:", chatCompletion.choices[0]?.message?.content || "No content");
    } catch (error) {
        console.error("❌ FAILED:", error.message);
    }
}

testGroq();
