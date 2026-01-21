"""
Test script for AgriAssist Chatbot
Run this to verify the chatbot is working correctly
"""

import requests
import json

# API endpoint
BASE_URL = "http://localhost:8000"

def test_health():
    """Test if the API is running"""
    print("🔍 Testing API health...")
    try:
        response = requests.get(f"{BASE_URL}/health")
        if response.status_code == 200:
            print("✅ API is healthy!")
            print(f"   Response: {response.json()}")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Cannot connect to API: {e}")
        print("   Make sure the backend is running!")
        return False

def test_chat(message, language="English"):
    """Test the chatbot with a message"""
    print(f"\n💬 Testing chat in {language}...")
    print(f"   Question: {message}")
    
    try:
        response = requests.post(
            f"{BASE_URL}/chat",
            json={
                "message": message,
                "language": language,
                "context": ""
            }
        )
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ Response received:")
            print(f"   {result['response'][:200]}...")
            return True
        else:
            print(f"❌ Chat failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Chat error: {e}")
        return False

def main():
    print("=" * 60)
    print("  AgriAssist Chatbot Test Suite")
    print("=" * 60)
    
    # Test 1: Health check
    if not test_health():
        print("\n⚠️  Backend is not running. Start it first with run_chatbot.bat")
        return
    
    # Test 2: English chat
    test_chat("What are the best practices for rice cultivation?", "English")
    
    # Test 3: Telugu chat (తెలుగు)
    test_chat("వరి సాగుకు ఉత్తమ పద్ధతులు ఏమిటి?", "Telugu")
    
    # Test 4: Hindi chat (हिंदी)
    test_chat("धान की खेती के लिए सर्वोत्तम तरीके क्या हैं?", "Hindi")
    
    # Test 5: Another Telugu example
    test_chat("టమాటా పంటకు ఎరువులు ఎలా వేయాలి?", "Telugu")
    
    # Test 6: Another Hindi example
    test_chat("टमाटर की फसल के लिए खाद कैसे डालें?", "Hindi")
    
    print("\n" + "=" * 60)
    print("  Test Complete!")
    print("=" * 60)

if __name__ == "__main__":
    main()
