import os
import json
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import google.generativeai as genai
from fastapi.middleware.cors import CORSMiddleware

# ---------------------------------------------------------
# App Initialization
# ---------------------------------------------------------
app = FastAPI(title="AgriAssist Chatbot API", version="1.0")

# Enable CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------
# Load Knowledge Base
# ---------------------------------------------------------
KNOWLEDGE_PATH = os.path.join(os.path.dirname(__file__), "fertilizer_knowledge.json")
local_kb = {"crops": [], "nutrients": [], "navigation": []}

def load_kb():
    global local_kb
    try:
        if os.path.exists(KNOWLEDGE_PATH):
            with open(KNOWLEDGE_PATH, "r", encoding="utf-8") as f:
                local_kb = json.load(f)
            print(f"✅ Loaded Knowledge Base: {len(local_kb.get('crops', []))} crops, {len(local_kb.get('nutrients', []))} nutrients, {len(local_kb.get('navigation', []))} navigation intents.")
        else:
            print("⚠️ Warning: fertilizer_knowledge.json not found. Using empty KB.")
    except Exception as e:
        print(f"❌ Error loading knowledge base: {e}")

load_kb()

# ---------------------------------------------------------
# AI Configuration
# ---------------------------------------------------------
API_KEY = "AIzaSyA9q2q7TjVwKkx8Mbdkv9LqIVwUBoO6foQ"
genai.configure(api_key=API_KEY)

# Using gemini-flash-lite-latest for best availability
model = genai.GenerativeModel(
    model_name="models/gemini-flash-lite-latest",
    generation_config={"temperature": 0.4}
)

# ---------------------------------------------------------
# Request Schema
# ---------------------------------------------------------
class ChatInput(BaseModel):
    message: str
    context: str = ""
    language: str = "English"

# ---------------------------------------------------------
# Routes
# ---------------------------------------------------------
@app.get("/")
def home():
    return {
        "status": "running",
        "message": "AgriAssist Chatbot API is active 🚀",
        "version": "1.0"
    }

@app.post("/chat")
def chat_agent(data: ChatInput):
    """
    Main chatbot endpoint
    Accepts: message, context (optional), language (optional)
    Returns: AI-generated response + optional navigation
    """
    try:
        query = data.message.lower().strip()
        lang_code = "te" if data.language == "Telugu" else "hi" if data.language == "Hindi" else "en"
        
        # ==========================================
        # OFFLINE GREETING HANDLER
        # ==========================================
        greetings = {
            "en": "Hello! I am your Fertilizer AI Chat. Ask me about fertilizers, nutrients, or soil health.",
            "te": "హలో! నేను మీ ఎరువుల AI చాట్. ఎరువులు, పోషకాలు లేదా నేల ఆరోగ్యం గురించి అడగండి.",
            "hi": "नमस्ते! मैं आपका उर्वरक AI चैट हूँ। उर्वरकों, पोषक तत्वों या मिट्टी के स्वास्थ्य के बारे में पूछें।"
        }
        
        greeting_keywords = ["hi", "hello", "hey", "హలో", "నమస్కారం", "नमस्ते", "हेलो", "how are you", "who are you"]
        if any(msg in query for msg in greeting_keywords):
            return {"response": greetings[lang_code]}

        # ==========================================
        # OFFLINE KNOWLEDGE & NAVIGATION ENGINE
        # ==========================================
        
        # 1. Check Navigation Intents (Features like Scanner, Weather)
        for item in local_kb.get("navigation", []):
            if any(k in query for k in item["keywords"].get(lang_code, [])) or \
               any(k in query for k in item["keywords"].get("en", [])):
                return {
                    "response": item["response"].get(lang_code, item["response"]["en"]),
                    "navigate_to": item.get("navigate_to")
                }

        # 2. Check Crops (Rice, Maize, Cotton, Sugarcane, etc.)
        for item in local_kb.get("crops", []):
            if any(k in query for k in item["keywords"].get(lang_code, [])) or \
               any(k in query for k in item["keywords"].get("en", [])):
                return {
                    "response": f"[Suggested Topic: 🌱 Nutrient Management]\n\n" + item["response"].get(lang_code, item["response"]["en"])
                }

        # 3. Check Nutrients (NPK, Urea, etc.)
        for item in local_kb.get("nutrients", []):
            if any(k in query for k in item["keywords"].get(lang_code, [])) or \
               any(k in query for k in item["keywords"].get("en", [])):
                return {
                    "response": f"[Suggested Topic: 🌱 Nutrient Management]\n\n" + item["response"].get(lang_code, item["response"]["en"])
                }

        # If not in local KB, use Gemini AI
        system_instruction = f"""
"You are “Fertilizer AI Chat”, an OFFLINE, DOMAIN-RESTRICTED,
MULTILINGUAL agricultural expert assistant.

You run COMPLETELY OFFLINE using a local language model.
You do NOT depend on any paid APIs or cloud services.

=====================================================
CORE DOMAIN (STRICT)
=====================================================

You are trained ONLY on:
✔ Fertilizer usage
✔ Nutrient management
✔ Soil health
✔ Crop nutrition

=====================================================
SUPPORTED LANGUAGES
=====================================================
• English, Telugu (తెలుగు), Hindi (हिंदी)
Current User Language Preference: {data.language}

=====================================================
DOMAIN GUARDRAIL
=====================================================
If user asks anything NOT related to fertilizers, nutrients, soil, or crops, reply politely in the SAME language stating you only cover these topics.

=====================================================
ANSWER FORMAT
=====================================================
[Suggested Topic: 🌱 Nutrient Management]
🌾 Crop:
🧪 Fertilizer / Nutrient:
📏 Dosage:
⏱️ Timing:
ℹ️ Explanation:
⚠️ Safety Tip:

USER QUERY: {data.message}
"""

        response = model.generate_content(system_instruction)

        if hasattr(response, 'text'):
            return {"response": response.text}
        elif hasattr(response, 'candidates') and response.candidates:
            return {"response": response.candidates[0].content.parts[0].text}
        
        return {"response": "I am gathering the latest data. Please ask again."}

    except Exception as e:
        print(f"Chat Error: {str(e)}")
        if "429" in str(e) or "quota" in str(e).lower():
            return {
                "response": "Daily AI limit reached. Please try asking about 'Rice', 'Maize', 'Cotton', or 'Soil' to use my offline knowledge base."
            }
        return {"response": "Service busy. Please retry in a moment."}

@app.get("/health")
def health_check():
    return {"status": "healthy", "api_configured": True}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)
