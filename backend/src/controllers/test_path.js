const path = require('path');
const fs = require('fs');

const dir = path.join(__dirname, '../../../CHATBOT');
const file = path.join(dir, 'voice_bot_training_data.json');

console.log('Resolved Dir:', dir);
console.log('Resolved File:', file);
console.log('Exists:', fs.existsSync(file));

try {
    const data = fs.readFileSync(file, 'utf-8');
    const json = JSON.parse(data);
    console.log('JSON Loaded. Intents:', json.intents.length);
} catch (e) {
    console.error('Error:', e.message);
}
