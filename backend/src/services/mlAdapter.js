const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

class MLAdapter {
    constructor() {
        this.baseUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
    }

    async predictDisease(imagePath) {
        try {
            const formData = new FormData();
            formData.append('file', fs.createReadStream(imagePath));

            const response = await axios.post(`${this.baseUrl}/predict/disease`, formData, {
                headers: {
                    ...formData.getHeaders()
                }
            });

            return response.data;
        } catch (error) {
            console.error('ML Service Error (Disease):', error.message);
            return null; // Return null to trigger fallback
        }
    }

    async predictFertilizer(data) {
        try {
            const response = await axios.post(`${this.baseUrl}/predict/fertilizer`, data);
            return response.data;
        } catch (error) {
            console.error('ML Service Error (Fertilizer):', error.message);
            return null;
        }
    }

    async predictYield(data) {
        try {
            const response = await axios.post(`${this.baseUrl}/predict/yield`, data);
            return response.data;
        } catch (error) {
            console.error('ML Service Error (Yield):', error.message);
            return null;
        }
    }

    async predictMarket(data) {
        try {
            const response = await axios.post(`${this.baseUrl}/predict/market`, data);
            return response.data;
        } catch (error) {
            console.error('ML Service Error (Market):', error.message);
            return null;
        }
    }

    async matchSchemes(context) {
        try {
            const response = await axios.post(`${this.baseUrl}/match/schemes`, context);
            return response.data;
        } catch (error) {
            console.error('ML Service Error (Schemes):', error.message);
            return null;
        }
    }
}

module.exports = new MLAdapter();
