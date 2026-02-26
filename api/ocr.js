import { createWorker } from 'tesseract.js';
import { IncomingForm } from 'formidable';
import fs from 'fs';

export const config = {
    api: {
        bodyParser: false,
    },
};

export default async function handler(req, res) {
    // --- ADD CORS HEADERS ---
    res.setHeader('Access-Control-Allow-Credentials', true)
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT')
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version')

    if (req.method === 'OPTIONS') {
        res.status(200).end()
        return
    }
    // -------------------------

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const form = new IncomingForm();

    return new Promise((resolve, reject) => {
        form.parse(req, async (err, fields, files) => {
            if (err) {
                res.status(500).json({ error: 'Failed to parse form' });
                return resolve();
            }

            const file = files.image?.[0] || files.image;
            if (!file) {
                res.status(400).json({ error: 'No image uploaded' });
                return resolve();
            }

            const language = fields.language?.[0] || fields.language || 'eng';

            try {
                const worker = await createWorker(language);
                const { data: { text } } = await worker.recognize(file.filepath);
                await worker.terminate();

                res.status(200).json({ text });
                resolve();
            } catch (error) {
                console.error('OCR API Error:', error);
                res.status(500).json({ error: 'OCR processing failed', details: error.message });
                resolve();
            }
        });
    });
}
