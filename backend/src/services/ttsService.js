const axios = require('axios');

class TtsService {
    constructor() {
        this.apiKey = process.env.ELEVENLABS_API_KEY;
        this.baseUrl = 'https://api.elevenlabs.io/v1';
        // 'Charlotte' - Calm and clear voice, good for narrations
        // You can change this ID to any other voice ID from ElevenLabs
        this.voiceId = 'XB0fDUnXU5powFXDhCwa';
    }

    async generateAudioStream(text) {
        if (!this.apiKey) {
            throw new Error('ELEVENLABS_API_KEY is missing');
        }

        try {
            const response = await axios({
                method: 'post',
                url: `${this.baseUrl}/text-to-speech/${this.voiceId}/stream`,
                data: {
                    text: text,
                    model_id: "eleven_multilingual_v2",
                    voice_settings: {
                        stability: 0.5,
                        similarity_boost: 0.75
                    }
                },
                headers: {
                    'Accept': 'audio/mpeg',
                    'xi-api-key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                responseType: 'stream'
            });

            return response.data;
        } catch (error) {
            console.error('ElevenLabs TTS Error:', error.response?.data || error.message);
            throw error;
        }
    }
}

module.exports = new TtsService();
