# Agri Assist Voice Chatbot - Complete Source Code & Model Data

This document contains the complete "Model Code" (Rule-Based Logic) and "Training Data" (Intent Patterns) for the Agri Assist Voice Chatbot.

---

## 1. Training Data & Patterns (The "Brain")

These are the keywords and patterns the bot acts upon. You can "train" the bot by adding more keywords to these lists.

### Intent Classification
**File Location:** `backend/src/controllers/copilotController.js` (inside `patterns` object)

| Intent ID | Description | English Keywords (Triggers) | Telugu Keywords | Hindi Keywords |
| :--- | :--- | :--- | :--- | :--- |
| **schemes** | Government subsidies & loans | `scheme`, `subsidy`, `pm kisan`, `insurance`, `loan`, `waiver` | `పథకం`, `సబ్సిడీ`, `రైతు బంధు`, `బీమా`, `రుణ` | `योजना`, `सब्सिडी`, `बीमा`, 'ऋण` |
| **crop_practice** | Farming techniques | `sowing`, `seed rate`, `spacing`, `organic`, `yield` | `విత్తనం`, `దూరం`, `సేంద్రీయ`, `దిగుబడి` | `बुवाई`, `बीज`, `जैविक`, `उपज` |
| **pest_control** | Disease & insect management | `worm`, `borer`, 'beetle', `rot`, `wilt`, `medicine`, `pesticide` | `పురుగు`, `దోమ`, `తెగులు`, `మందు`, `నివారణ` | `कीड़ा`, `इल्ली`, `रोग`, `दवा`, `कीटनाशक` |
| **market_economics** | Prices & selling | `msp`, `export`, `cold storage`, `enam`, `price` | `మద్దతు ధర`, `ఎగుమతి`, `గిడ్డంగి`, `ధర` | `एमएसपी`, `निर्यात`, `कोल्ड स्टोरेज`, `कीमत` |
| **weather_planning** | Weather risks | `monsoon`, `cyclone`, `rain`, `drought` | `రుతుపవనాలు`, `తుఫాను`, `వర్షం`, `కరువు` | `मानसून`, `चक्रवात`, `बारिश`, `सूखा` |
| **machinery** | Tools & Equipment | `tractor`, `drone`, `sprayer`, `rent` | `ట్రాక్టర్`, `డ్రోన్`, `యంత్రం`, `అద్దె` | `ट्रैक्टर`, `ड्रोन`, `मशीन`, `किराया` |

---

## 2. Model Logic Code (The "Engine")

This is the Node.js controller that processes valid input against the training data.

### `copilotController.js`

```javascript
/* 
 * AGRI ASSIST INTELLIGENT COPILOT ENGINE
 * Logic: Rule-Based Intent Classification & Context-Aware Response Generation
 */

const { formatResponse } = require('../utils/responseFormatter');

// @desc    Handle AI Copilot rule-based query
// @route   POST /api/ai/copilot
const handleCopilotQuery = async (req, res, next) => {
    try {
        const { text, state, district, season, crop } = req.body;

        if (!text) {
            return res.status(400).json(formatResponse(false, 'Query text is required'));
        }

        const query = text.toLowerCase().trim();
        let lang = req.body.language || 'english';

        // 1. Language Auto-Detection
        if (lang === 'english' || !lang) {
            if (/[\u0C00-\u0C7F]/.test(query)) lang = 'telugu';
            else if (/[\u0900-\u097F]/.test(query)) lang = 'hindi';
        }

        // 2. Training Patterns (The Model Data)
        const patterns = {
            schemes: [
                'scheme', 'subsidy', 'pm kisan', 'rythu bandhu', 'insurance', 'loan', 'waiver', 'kcc', 'credit card',
                'పథకం', 'సబ్సిడీ', 'రైతు బంధు', 'బీమా', 'రుణ', 'మాఫీ', 'సోలార్',
                'योजना', 'सब्सिडी', 'बीमा', 'ऋण', 'माफी', 'क्रेडिट कार्ड', 'सौर'
            ],
            crop_practice: [
                'sowing', 'seed rate', 'spacing', 'intercropping', 'organic', 'yield', 'rotation',
                'విత్తనం', 'దూరం', 'అంతర పంట', 'సేంద్రీయ', 'మల్చింగ్', 'దిగుబడి',
                'बुवाई', 'बीज', 'जैविक', 'उपज', 'किस्म', 'खेती'
            ],
            pest_control: [
                'worm', 'borer', 'beetle', 'aphid', 'rot', 'wilt', 'rust', 'medicine', 'pesticide',
                'పురుగు', 'లద్ధె పురుగు', 'దోమ', 'తెగులు', 'మందు', 'నివారణ',
                'कीड़ा', 'इल्ली', 'रोग', 'दवा', 'कीटनाशक', 'वायरस'
            ],
            market_economics: [
                'msp', 'export', 'cold storage', 'enam', 'warehouse', 'price',
                'మద్దతు ధర', 'ఎగుమతి', 'కోల్డ్ స్టోరేజ్', 'వెల', 'గిడ్డంగి',
                'एमएसपी', 'निर्यात', 'कोल्ड स्टोरेज', 'बाजार', 'गोदाम', 'कीमत'
            ],
            weather_planning: [
                'monsoon', 'cyclone', 'frost', 'water saving', 'rain', 'drought',
                'రుతుపవనాలు', 'తుఫాను', 'మంచు', 'నీటి పొదుపు', 'వర్షం', 'కరువు',
                'मानसून', 'चक्रवात', 'बारिश', 'सूखा', 'मौसम'
            ],
            machinery: [
                'tractor', 'harvester', 'drone', 'sprayer', 'rent', 'cost',
                'ట్రాక్టర్', 'హార్వెస్టర్', 'డ్రోన్', 'యంత్రం', 'అద్దె',
                'ट्रैक्टर', 'हार्वेस्टर', 'ड्रोन', 'मशीन', 'किराया'
            ]
        };

        // 3. Intent Classification Logic
        let intent = 'unsupported';
        for (const [key, keywords] of Object.entries(patterns)) {
            if (keywords.some(kw => query.includes(kw))) {
                intent = key;
                break;
            }
        }

        // 4. Response Generation (The "Output Layer")
        let answer = '';
        let suggested_actions = [];

        if (intent === 'unsupported') {
            // Fallback response
            answer = lang === 'telugu'
                ? 'క్షమించండి, దీని గురించి నాకు సమాచారం లేదు. దయచేసి పంటలు, ధరలు లేదా పథకాల గురించి అడగండి.'
                : lang === 'hindi'
                    ? 'क्षमा करें, मुझे इसकी जानकारी नहीं है। कृपया फसल, कीमत या योजनाओं के बारे में पूछें।'
                    : 'I am sorry, I do not have info on that. Please ask about crops, prices, or schemes.';
            suggested_actions = ['Crop Advice', 'Schemes', 'Market Prices'];
        } else {
            // Get specific guidance based on intent + context (district/season)
            const guidance = getGuidance(intent, lang, district, season, crop, text);
            answer = guidance.answer;
            suggested_actions = guidance.actions;
        }

        const response = {
            language: lang,
            intent: intent,
            answer: answer,
            suggested_actions: suggested_actions
        };

        res.status(200).json(formatResponse(true, 'Guidance retrieved', response));

    } catch (error) {
        next(error);
    }
};

// 5. Context-Aware Guidance Function
function getGuidance(intent, lang, district, season, crop, originalText) {
    const isEnglish = lang === 'english';
    const isHindi = lang === 'hindi';
    const dist = district || (isEnglish ? 'your district' : isHindi ? 'आपका जिला' : 'మీ జిల్లా');
    
    // ... (Detailed switch-case logic for specific responses goes here as seen in the main file)
    // For brevity, a generic example is shown below:
    
    let answer = "";
    let actions = [];

    switch (intent) {
        case 'schemes':
            answer = isEnglish 
                ? "PM Kisan and Rythu Bandhu are active. Visit your local agriculture office."
                : isHindi
                    ? "पीएम किसान और रायथु बंधु सक्रिय हैं। अपने स्थानीय कृषि कार्यालय में जाएँ।"
                    : "పిఎం కిసాన్ మరియు రైతు బంధు పథకాలు ఉన్నాయి. వ్యవసాయ అధికారిని కలవండి.";
            actions = ["Check Status", "Apply Online"];
            break;
        // ... Add cases for other intents
    }
    
    return { answer, actions };
}

module.exports = { handleCopilotQuery };
```

---

## 3. Frontend Integration Code

This component (`VoiceAssistant.tsx` or `AICopilot.tsx`) captures audio, converts it to text, sends it to the backend model above, and speaks the response.

### Key Logic Snippet (React)

```typescript
// Voice Recognition Setup
const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleUserQuery(transcript); // Send to backend
    };
    recognition.start();
};

// Processing Response
const handleUserQuery = async (text: string) => {
    // API Call to Backend Model
    const response = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            text, 
            language: currentLanguage,
            district: userProfile.district 
        })
    });
    
    const data = await response.json();
    
    // Speak Output
    speak(data.answer, data.language);
};

// Text-to-Speech (TTS)
const speak = (text: string, lang: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'telugu' ? 'te-IN' : lang === 'hindi' ? 'hi-IN' : 'en-US';
    window.speechSynthesis.speak(utterance);
};
```
