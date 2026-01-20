const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testAnalyze() {
    try {
        const formData = new FormData();
        // Create a dummy image file if it doesn't exist
        const testImagePath = path.join(__dirname, 'test_image.jpg');
        if (!fs.existsSync(testImagePath)) {
            // Create a small blank text file as "image" just to test flow, 
            // though backend might reject it if it checks signature carefully.
            // Better to assume user has an image or create a very simple valid jpg buffer.
            // Using a simple 1x1 pixel white jpg base64 converted to buffer
            const base64Jpg = "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q==";
            fs.writeFileSync(testImagePath, Buffer.from(base64Jpg, 'base64'));
        }

        formData.append('image', fs.createReadStream(testImagePath));
        formData.append('cropType', 'tomato');

        console.log('Sending request to http://localhost:5000/api/crop/analyze...');

        const response = await axios.post('http://localhost:5000/api/crop/analyze', formData, {
            headers: {
                ...formData.getHeaders()
            }
        });

        console.log('Response Status:', response.status);
        console.log('Symptoms:', JSON.stringify(response.data.data.results.symptoms, null, 2));

    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) {
            console.error('Server Data:', error.response.data);
        }
    }
}

testAnalyze();
