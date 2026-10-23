import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  askLanguageTutor,
  TutorRequest,
  categorizeAndEnrichWords,
  BatchCategorizeRequest,
  generateDeckAndGrammar,
  GenerateDeckRequest,
  analyzePronunciation,
  PronunciationCoachRequest,
} from './src/server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    app: 'Đậu Language',
    timestamp: new Date().toISOString(),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// AI Language Tutor endpoint
app.post('/api/tutor', async (req: Request, res: Response) => {
  try {
    const tutorRequest: TutorRequest = req.body;
    if (!tutorRequest || !tutorRequest.userMessage) {
      return res.status(400).json({ error: 'Nội dung tin nhắn không được để trống' });
    }
    const response = await askLanguageTutor(tutorRequest);
    return res.json(response);
  } catch (error) {
    console.error('API /api/tutor error:', error);
    return res.status(500).json({ error: 'Lỗi xử lý yêu cầu gia sư AI' });
  }
});

// Feature 1: AI Batch Ingestion & Auto Categorizer
app.post('/api/batch-categorize-words', async (req: Request, res: Response) => {
  try {
    const body: BatchCategorizeRequest = req.body;
    if (!body || !body.rawContent) {
      return res.status(400).json({ error: 'Nội dung tài liệu/từ vựng không được để trống' });
    }
    const result = await categorizeAndEnrichWords(body);
    return res.json(result);
  } catch (error) {
    console.error('API /api/batch-categorize-words error:', error);
    return res.status(500).json({ error: 'Lỗi phân tích và làm giàu từ vựng đa nguồn' });
  }
});

// Feature 2: AI Deck & Grammar Generator
app.post('/api/generate-deck-grammar', async (req: Request, res: Response) => {
  try {
    const body: GenerateDeckRequest = req.body;
    if (!body || !body.topicOrText) {
      return res.status(400).json({ error: 'Chủ đề hoặc bài đọc không được để trống' });
    }
    const result = await generateDeckAndGrammar(body);
    return res.json(result);
  } catch (error) {
    console.error('API /api/generate-deck-grammar error:', error);
    return res.status(500).json({ error: 'Lỗi sinh bộ thẻ & ngữ pháp chuyên sâu' });
  }
});

// Feature 3: AI Pronunciation & Phonetic Coach
app.post('/api/pronunciation-coach', async (req: Request, res: Response) => {
  try {
    const body: PronunciationCoachRequest = req.body;
    if (!body || !body.targetText) {
      return res.status(400).json({ error: 'Câu mẫu không được để trống' });
    }
    const result = await analyzePronunciation(body);
    return res.json(result);
  } catch (error) {
    console.error('API /api/pronunciation-coach error:', error);
    return res.status(500).json({ error: 'Lỗi phân tích phát âm & khẩu hình' });
  }
});

// Feature: Google Translate TTS Audio Proxy Endpoint (Cache 24h & Bypass CORS)
app.get('/api/tts', async (req: Request, res: Response) => {
  try {
    const lang = (req.query.tl || req.query.lang || 'en') as string;
    const text = (req.query.q || req.query.text || '') as string;
    if (!text) {
      return res.status(400).send('Missing text parameter');
    }

    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
    const upstreamRes = await fetch(ttsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
    });

    if (!upstreamRes.ok) {
      return res.status(upstreamRes.status).send('Google TTS upstream error');
    }

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache 24 giờ
    const arrayBuffer = await upstreamRes.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    console.warn('TTS proxy error:', err);
    return res.status(502).send('TTS proxy failed');
  }
});

// In production, serve built frontend assets
const distPath = path.resolve(__dirname, 'dist');
app.use(express.static(distPath));

// For SPA routing
app.get('*', (_req: Request, res: Response) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`LinguaZen server is running on http://0.0.0.0:${PORT}`);
});
