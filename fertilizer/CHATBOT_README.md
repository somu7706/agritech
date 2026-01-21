# AgriAssist AI Chatbot - Standalone Code

A simple, working chatbot implementation using Google's Gemini AI for agricultural assistance.

![AgriAssist Interface](C:/Users/DESIGNER ADMIN/.gemini/antigravity/brain/310d3368-f70a-4a59-af7a-37e164526a8c/uploaded_image_1768980959811.png)

## 📁 Files Included

1. **[chatbot_backend.py](file:///C:/Users/DESIGNER%20ADMIN/.gemini/antigravity/brain/310d3368-f70a-4a59-af7a-37e164526a8c/chatbot_backend.py)** - Main backend server
2. **[chatbot_requirements.txt](file:///C:/Users/DESIGNER%20ADMIN/.gemini/antigravity/brain/310d3368-f70a-4a59-af7a-37e164526a8c/chatbot_requirements.txt)** - Python dependencies
3. **[run_chatbot.bat](file:///C:/Users/DESIGNER%20ADMIN/.gemini/antigravity/brain/310d3368-f70a-4a59-af7a-37e164526a8c/run_chatbot.bat)** - One-click launcher
4. **[test_chatbot.py](file:///C:/Users/DESIGNER%20ADMIN/.gemini/antigravity/brain/310d3368-f70a-4a59-af7a-37e164526a8c/test_chatbot.py)** - Test script

## 🚀 Quick Start

### Option 1: One-Click Launch (Easiest)
```bash
# Just double-click this file:
run_chatbot.bat
```

### Option 2: Manual Setup
```bash
# 1. Install dependencies
pip install -r chatbot_requirements.txt

# 2. Run the backend
python chatbot_backend.py
```

## 📡 API Endpoints

Once running, the API will be available at `http://localhost:8000`

### 1. Chat Endpoint
**POST** `/chat`

```json
{
  "message": "What are the best practices for rice cultivation?",
  "language": "English",
  "context": ""
}
```

**Response:**
```json
{
  "response": "Here are the best practices for rice cultivation..."
}
```

### 2. Health Check
**GET** `/health`

Returns the API status and configuration.

### 3. API Documentation
Visit `http://localhost:8000/docs` for interactive API documentation.

## 🌐 Supported Languages

### Primary Languages (Fully Tested)
- **English** - Full support
- **Telugu (తెలుగు)** - Full support
- **Hindi (हिंदी)** - Full support

### Additional Languages
- Marathi (मराठी)
- Tamil (தமிழ்)
- Kannada (ಕನ್ನಡ)
- Any language supported by Gemini AI

## 🧪 Testing

Run the test script to verify everything works:

```bash
python test_chatbot.py
```

This will test:
- ✅ API health check
- ✅ English chat
- ✅ Telugu chat
- ✅ Marathi chat

## 💡 Usage Examples

### Python Example
```python
import requests

response = requests.post(
    "http://localhost:8000/chat",
    json={
        "message": "How to grow tomatoes?",
        "language": "English"
    }
)

print(response.json()["response"])
```

### JavaScript/Fetch Example
```javascript
fetch('http://localhost:8000/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message: 'How to grow tomatoes?',
    language: 'English'
  })
})
.then(res => res.json())
.then(data => console.log(data.response));
```

### cURL Example
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "How to grow tomatoes?", "language": "English"}'
```

## 🔧 Configuration

### Change API Key
Edit [chatbot_backend.py](file:///C:/Users/DESIGNER%20ADMIN/.gemini/antigravity/brain/310d3368-f70a-4a59-af7a-37e164526a8c/chatbot_backend.py) line 25:
```python
API_KEY = "your-api-key-here"
```

### Change Port
Edit line 73:
```python
uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
```

### Adjust AI Temperature
Edit line 31 (0.0 = focused, 1.0 = creative):
```python
generation_config={"temperature": 0.4}
```

## 🛠️ Troubleshooting

### Issue: "Cannot connect to API"
**Solution:** Make sure the backend is running first.

### Issue: "429 Quota Error"
**Solution:** The API has daily limits. Wait a few minutes or use a different API key.

### Issue: "Module not found"
**Solution:** Install dependencies:
```bash
pip install -r chatbot_requirements.txt
```

## 📊 Features

- ✅ Real-time AI responses
- ✅ Multi-language support
- ✅ Context-aware conversations
- ✅ Error handling and graceful degradation
- ✅ CORS enabled for frontend integration
- ✅ Auto-generated API documentation
- ✅ Health monitoring

## 🔗 Integration

This backend can be integrated with any frontend:
- React/Vue/Angular web apps
- Mobile apps (React Native, Flutter)
- Desktop applications
- Command-line tools
- Chatbot interfaces

The API is RESTful and accepts standard JSON requests.

## 📝 Notes

- The chatbot uses Google's Gemini Flash Lite model for fast, reliable responses
- All responses are generated in real-time
- The API includes automatic error handling and retry logic
- CORS is enabled for easy frontend integration

## 🎯 Next Steps

1. **Test the chatbot** - Run `test_chatbot.py`
2. **Integrate with your frontend** - Use the `/chat` endpoint
3. **Customize responses** - Modify the prompt in `chatbot_backend.py`
4. **Add features** - Extend the API with more endpoints

---

**Need help?** Check the API docs at `http://localhost:8000/docs` when the server is running.
