const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config();

// Modules to test
const aiService = require('./src/services/aiService');

async function runDiagnostics() {
    console.log("🔍 STARTING SYSTEM SELF-CHECK...\n");
    let errors = 0;

    // 1. CHECK FILE SYSTEM PermissionS
    try {
        console.log("📂 CHECKING FILE SYSTEM...");
        const uploadDir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadDir)) {
            console.error("❌ 'uploads' directory missing! Creating it...");
            fs.mkdirSync(uploadDir);
            console.log("✅ 'uploads' directory created.");
        } else {
            console.log("✅ 'uploads' directory exists.");
        }
    } catch (e) {
        console.error("❌ File System Error:", e.message);
        errors++;
    }

    // 2. CHECK DATABASE CONNECTION
    try {
        console.log("\n🛢️ CHECKING DATABASE...");
        if (!process.env.MONGO_URI) throw new Error("MONGO_URI missing in .env");

        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ Database Connected Successfully.");
        await mongoose.disconnect();
    } catch (e) {
        console.error("❌ Database Connection Failed:", e.message);
        errors++;
    }

    // 3. CHECK AI SERVICE (TEXT)
    try {
        console.log("\n🤖 CHECKING AI SERVICE (GROQ - TEXT)...");
        if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY missing in .env");

        const result = await aiService.generateAgriAdvice({
            text: "test query from self check",
            state: "TestState",
            district: "TestDistrict",
            season: "TestSeason",
            crop: "Rice"
        });

        if (result && result.answer) {
            console.log("✅ AI Text Generation Working. Response received.");
        } else {
            throw new Error("AI returned empty or invalid response.");
        }
    } catch (e) {
        console.error("❌ AI Service Error:", e.message);
        errors++;
    }

    console.log("\n-------------------------------------------");
    if (errors === 0) {
        console.log("✅ SYSTEM CHECK PASSED: All core systems operational.");
    } else {
        console.error(`⚠️ SYSTEM CHECK FAILED: Found ${errors} issues.`);
        process.exit(1);
    }
}

runDiagnostics();
