import express from 'express';
import multer from 'multer';
import cors from 'cors';
import { Readable } from 'stream';
import fetch from 'node-fetch';
import { createClient } from '@supabase/supabase-js';
// Explicitly load environment variables from .env file
import dotenv from 'dotenv';
import path from 'path';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });
console.log('SUPABASE_URL:', process.env.SUPABASE_URL);


const app = express();
const port = process.env.PORT || 4000;

const corsOptions = {
  origin: 'http://localhost:8080', // Adjust this to your frontend URL and port
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Configure multer for file uploads
const upload = multer({
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'audio/mpeg',
      'audio/mp3',
      'audio/mp4',
      'audio/mpeg',
      'audio/mpga',
      'audio/m4a',
      'audio/wav',
      'audio/webm',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

// Endpoint to handle audio file upload and transcription using Deepgram API
app.post('/api/transcribe', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const deepgramApiKey = process.env.DEEPGRAM_API_KEY;
    if (!deepgramApiKey) {
      return res.status(500).json({ error: 'Deepgram API key not configured' });
    }

    const response = await fetch('https://api.deepgram.com/v1/listen?punctuate=true&model=general&tier=enhanced', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${deepgramApiKey}`,
        'Content-Type': req.file.mimetype,
      },
      body: req.file.buffer,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Deepgram API error:', errorText);
      return res.status(response.status).json({ error: errorText });
    }

    const data = await response.json();
    const transcription = data.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';

    // Save transcription to Supabase
    if (transcription) {
      const { error } = await supabase.from('transcriptions').insert([
        {
          text: transcription,
          file_name: req.file.originalname,
          created_at: new Date().toISOString(),
          word_count: transcription.split(/\s+/).length,
        },
      ]);
      if (error) {
        console.error('Supabase insert error:', error);
      }
    }

    res.json({ transcription });
  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({ error: error.message || 'Transcription failed' });
  }
});

// Endpoint to get transcription history
app.get('/api/transcriptions', async (req, res) => {
  try {
    const { data, error } = await supabase.from('transcriptions').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Supabase select error:', error);
      return res.status(500).json({ error: error.message });
    }
    res.json(data);
  } catch (error) {
    console.error('Error fetching transcriptions:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch transcriptions' });
  }
});

// Endpoint to delete a transcription by id
app.delete('/api/transcriptions/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const { error } = await supabase.from('transcriptions').delete().eq('id', id);
    if (error) {
      console.error('Supabase delete error:', error);
      return res.status(500).json({ error: error.message });
    }
    res.json({ message: 'Transcription deleted' });
  } catch (error) {
    console.error('Error deleting transcription:', error);
    res.status(500).json({ error: error.message || 'Failed to delete transcription' });
  }
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
