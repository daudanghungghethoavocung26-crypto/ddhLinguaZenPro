import { SupabaseClient } from '@supabase/supabase-js';

export type EncyclopediaCategory =
  | 'Khoa học Vũ trụ'
  | 'Khoa học Tự nhiên & Sinh học'
  | 'Lịch sử & Văn hoá'
  | 'Công nghệ & Máy tính'
  | 'Sức khỏe & Y học'
  | 'Kiến thức Đời sống'
  | string;

export type EncyclopediaLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ArticleVocabularyItem {
  id?: string;
  article_id?: string;
  word: string;
  ipa?: string;
  meaning: string;
  example_sentence?: string;
  created_at?: string;
}

export interface KnowledgeEncyclopediaItem {
  id?: string;
  title: string;
  content_english: string;
  content_vietnamese: string;
  category: EncyclopediaCategory;
  level: EncyclopediaLevel;
  image_url?: string;
  created_at?: string;
  vocabulary?: ArticleVocabularyItem[];
  // Metadata for preview UI
  autoTaggedReason?: {
    categoryKeywords: string[];
    academicTermsCount: number;
    avgSentenceLength: number;
  };
}

export interface ImportBatchProgress {
  totalFiles: number;
  processedFiles: number;
  totalArticles: number;
  insertedArticles: number;
  totalVocabulary: number;
  insertedVocabulary: number;
  currentStep: string;
  isComplete: boolean;
  errors: string[];
  insertedRecords?: KnowledgeEncyclopediaItem[];
}

/**
 * Keyword dictionaries for automated category tagging
 */
const CATEGORY_RULES: Array<{
  category: EncyclopediaCategory;
  keywords: string[];
}> = [
  {
    category: 'Khoa học Vũ trụ',
    keywords: [
      'planet', 'star', 'space', 'galaxy', 'orbit', 'solar', 'universe',
      'astronaut', 'telescope', 'cosmos', 'asteroid', 'comet', 'gravity',
      'mars', 'jupiter', 'astronomy', 'interstellar', 'nebula', 'black hole',
      'satellite', 'lunar', 'extraterrestrial', 'milky way'
    ],
  },
  {
    category: 'Khoa học Tự nhiên & Sinh học',
    keywords: [
      'biology', 'cell', 'dna', 'organism', 'species', 'ecosystem',
      'evolution', 'photosynthesis', 'animal', 'plant', 'genetics',
      'biodiversity', 'marine', 'forest', 'habitat', 'fungi', 'bacteria',
      'ecology', 'climate change', 'geology', 'mineral'
    ],
  },
  {
    category: 'Lịch sử & Văn hoá',
    keywords: [
      'history', 'civilization', 'ancient', 'empire', 'dynasty', 'century',
      'revolution', 'heritage', 'monument', 'artifact', 'archaeology',
      'medieval', 'pharaoh', 'renaissance', 'monarch', 'war', 'colony',
      'tradition', 'folklore', 'treaty'
    ],
  },
  {
    category: 'Công nghệ & Máy tính',
    keywords: [
      'technology', 'computer', 'artificial intelligence', 'software',
      'algorithm', 'internet', 'network', 'machine learning', 'cybersecurity',
      'database', 'hardware', 'code', 'programming', 'digital', 'cloud computing',
      'blockchain', 'quantum', 'robotics'
    ],
  },
  {
    category: 'Sức khỏe & Y học',
    keywords: [
      'health', 'nutrition', 'diet', 'disease', 'exercise', 'medicine',
      'mental health', 'lifestyle', 'sleep', 'immune system', 'cardiovascular',
      'therapy', 'wellness', 'vitamin', 'metabolism', 'vaccine', 'brain'
    ],
  },
];

/**
 * Academic word list (AWL) & high-level C1/C2 indicator words
 */
const ACADEMIC_MARKERS = [
  'furthermore', 'nonetheless', 'paradigm', 'ubiquitous', 'synthesize',
  'empirical', 'juxtaposition', 'consequently', 'methodology', 'infrastructure',
  'disproportionate', 'unprecedented', 'deteriorate', 'comprehend', 'subsequent',
  'phenomenon', 'hypothesis', 'correlation', 'constitute', 'diminish',
  'predominant', 'qualitative', 'quantitative', 'conceptualize', 'differentiate',
  'intrinsic', 'inherent', 'scrutiny', 'facilitate', 'manifestation'
];

/**
 * Automated classifier for category based on content keywords
 */
export function classifyCategory(
  title: string,
  contentEnglish: string
): { category: EncyclopediaCategory; matchedKeywords: string[] } {
  const combined = `${title} ${contentEnglish}`.toLowerCase();
  let bestCategory: EncyclopediaCategory = 'Kiến thức Đời sống';
  let maxMatches = 0;
  let matchedKeywordsList: string[] = [];

  for (const rule of CATEGORY_RULES) {
    const matched = rule.keywords.filter((kw) =>
      new RegExp(`\\b${kw}\\b`, 'i').test(combined)
    );
    if (matched.length > maxMatches) {
      maxMatches = matched.length;
      bestCategory = rule.category;
      matchedKeywordsList = matched;
    }
  }

  return {
    category: bestCategory,
    matchedKeywords: matchedKeywordsList,
  };
}

/**
 * Automated classifier for CEFR difficulty level (Beginner, Intermediate, Advanced)
 */
export function classifyLevel(
  contentEnglish: string,
  vocabulary?: ArticleVocabularyItem[]
): {
  level: EncyclopediaLevel;
  academicTermsCount: number;
  avgSentenceLength: number;
} {
  const text = contentEnglish.trim();
  if (!text) {
    return { level: 'Beginner', academicTermsCount: 0, avgSentenceLength: 0 };
  }

  // Sentence split
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 0);
  const words = text.split(/\s+/).map((w) => w.toLowerCase().replace(/[^a-z]/g, ''));
  const totalWords = words.length;

  const avgSentenceLength = sentences.length > 0 ? totalWords / sentences.length : 0;

  // Count academic words
  const academicTermsCount = words.filter((w) => ACADEMIC_MARKERS.includes(w)).length;

  // Check long multi-syllable words (> 8 letters)
  const longWords = words.filter((w) => w.length >= 8);
  const longWordRatio = totalWords > 0 ? (longWords.length / totalWords) * 100 : 0;

  // Vocabulary list complexity
  const complexVocabCount =
    vocabulary?.filter((v) => v.word.length >= 8 || v.meaning.length > 25).length || 0;

  let level: EncyclopediaLevel = 'Beginner';

  if (
    academicTermsCount >= 3 ||
    avgSentenceLength >= 20 ||
    longWordRatio >= 18 ||
    complexVocabCount >= 4
  ) {
    level = 'Advanced';
  } else if (
    academicTermsCount >= 1 ||
    avgSentenceLength >= 12 ||
    longWordRatio >= 10 ||
    complexVocabCount >= 2
  ) {
    level = 'Intermediate';
  } else {
    level = 'Beginner';
  }

  return {
    level,
    academicTermsCount,
    avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
  };
}

/**
 * Parses raw JSON string into knowledge encyclopedia items with validation
 */
export function parseEncyclopediaJSON(jsonText: string): KnowledgeEncyclopediaItem[] {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err: any) {
    throw new Error(`Định dạng JSON không hợp lệ: ${err.message}`);
  }

  const rawList = Array.isArray(parsed) ? parsed : [parsed];
  const items: KnowledgeEncyclopediaItem[] = [];

  for (const raw of rawList) {
    if (!raw.title || (!raw.content_english && !raw.content)) {
      continue;
    }

    const title = String(raw.title || '').trim();
    const contentEnglish = String(raw.content_english || raw.content || '').trim();
    const contentVietnamese = String(
      raw.content_vietnamese || raw.vietnamese || raw.translation || 'Bản dịch đang cập nhật'
    ).trim();

    // Vocabulary items parsing
    const rawVocab = Array.isArray(raw.vocabulary) ? raw.vocabulary : [];
    const vocabulary: ArticleVocabularyItem[] = rawVocab.map((v: any) => ({
      word: String(v.word || '').trim(),
      ipa: v.ipa ? String(v.ipa).trim() : `/${String(v.word || '').toLowerCase()}/`,
      meaning: String(v.meaning || v.vietnamese || 'Đang cập nhật').trim(),
      example_sentence: v.example_sentence || v.example || '',
    })).filter((v: ArticleVocabularyItem) => v.word.length > 0);

    // Auto classification
    const { category, matchedKeywords } = classifyCategory(title, contentEnglish);
    const { level, academicTermsCount, avgSentenceLength } = classifyLevel(
      contentEnglish,
      vocabulary
    );

    items.push({
      title,
      content_english: contentEnglish,
      content_vietnamese: contentVietnamese,
      category: raw.category || category,
      level: raw.level || level,
      image_url:
        raw.image_url ||
        raw.image ||
        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
      vocabulary,
      autoTaggedReason: {
        categoryKeywords: matchedKeywords,
        academicTermsCount,
        avgSentenceLength,
      },
    });
  }

  return items;
}

/**
 * Parses CSV text into knowledge encyclopedia items
 * Supports headers: title, content_english, content_vietnamese, category, level, image_url, vocabulary
 */
export function parseEncyclopediaCSV(csvText: string): KnowledgeEncyclopediaItem[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('File CSV phải có ít nhất một dòng tiêu đề (header) và một dòng dữ liệu.');
  }

  // Helper for CSV line split respecting quotes
  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' || char === "'") {
        if (inQuotes && line[i + 1] === char) {
          cur += char;
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const header = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ''));
  const items: KnowledgeEncyclopediaItem[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0 || values.every((v) => v === '')) continue;

    const row: Record<string, string> = {};
    header.forEach((col, idx) => {
      row[col] = values[idx] || '';
    });

    const title = row['title'] || row['tieude'] || `Bài viết #${i}`;
    const contentEnglish = row['content_english'] || row['content'] || row['noidung'] || '';
    const contentVietnamese =
      row['content_vietnamese'] || row['vietnamese'] || row['dich'] || 'Bản dịch đang cập nhật';
    const imageUrl =
      row['image_url'] ||
      row['image'] ||
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80';

    if (!contentEnglish) continue;

    // Vocab can be formatted like "word1:ipa:meaning;word2:ipa:meaning" or JSON string
    let vocabulary: ArticleVocabularyItem[] = [];
    const vocabRaw = row['vocabulary'] || row['tuvung'] || '';
    if (vocabRaw) {
      if (vocabRaw.startsWith('[') || vocabRaw.startsWith('{')) {
        try {
          const parsedV = JSON.parse(vocabRaw);
          vocabulary = Array.isArray(parsedV) ? parsedV : [parsedV];
        } catch {
          // fallback to delimiter
        }
      }
      if (vocabulary.length === 0) {
        const vocabParts = vocabRaw.split(';');
        vocabParts.forEach((part) => {
          const tokens = part.split(':').map((t) => t.trim());
          if (tokens[0]) {
            vocabulary.push({
              word: tokens[0],
              ipa: tokens[1] || `/${tokens[0].toLowerCase()}/`,
              meaning: tokens[2] || 'Đang cập nhật',
              example_sentence: tokens[3] || '',
            });
          }
        });
      }
    }

    const { category, matchedKeywords } = classifyCategory(title, contentEnglish);
    const { level, academicTermsCount, avgSentenceLength } = classifyLevel(
      contentEnglish,
      vocabulary
    );

    items.push({
      title,
      content_english: contentEnglish,
      content_vietnamese: contentVietnamese,
      category: row['category'] || category,
      level: (row['level'] as EncyclopediaLevel) || level,
      image_url: imageUrl,
      vocabulary,
      autoTaggedReason: {
        categoryKeywords: matchedKeywords,
        academicTermsCount,
        avgSentenceLength,
      },
    });
  }

  return items;
}

/**
 * Optimized Bulk Insert to Supabase with chunking to protect Free Tier limits
 * - Chunks articles by ARTICLE_BATCH_SIZE (default 20)
 * - Retrieves inserted article IDs
 * - Chunks vocabulary by VOCAB_BATCH_SIZE (default 50) referencing article IDs
 */
export async function executeBulkInsertToSupabase(
  client: SupabaseClient,
  items: KnowledgeEncyclopediaItem[],
  onProgress?: (progress: ImportBatchProgress) => void
): Promise<{
  success: boolean;
  insertedArticles: number;
  insertedVocabulary: number;
  errors: string[];
}> {
  const ARTICLE_BATCH_SIZE = 20;
  const VOCAB_BATCH_SIZE = 50;

  const totalArticles = items.length;
  const totalVocabulary = items.reduce((sum, it) => sum + (it.vocabulary?.length || 0), 0);
  const errors: string[] = [];

  let insertedArticlesCount = 0;
  let insertedVocabCount = 0;

  const notify = (step: string, isComplete = false) => {
    if (onProgress) {
      onProgress({
        totalFiles: 1,
        processedFiles: isComplete ? 1 : 0,
        totalArticles,
        insertedArticles: insertedArticlesCount,
        totalVocabulary,
        insertedVocabulary: insertedVocabCount,
        currentStep: step,
        isComplete,
        errors,
        insertedRecords: items,
      });
    }
  };

  notify(`Bắt đầu xử lý ${totalArticles} bài viết bách khoa và ${totalVocabulary} từ vựng...`);

  // Step 1: Chunked insert for knowledge_encyclopedia
  for (let i = 0; i < items.length; i += ARTICLE_BATCH_SIZE) {
    const chunk = items.slice(i, i + ARTICLE_BATCH_SIZE);
    notify(
      `Đang tải bài viết khối ${Math.floor(i / ARTICLE_BATCH_SIZE) + 1}/${Math.ceil(
        items.length / ARTICLE_BATCH_SIZE
      )} lên Supabase...`
    );

    const payloadArticles = chunk.map((c) => ({
      title: c.title,
      content_english: c.content_english,
      content_vietnamese: c.content_vietnamese,
      category: c.category,
      level: c.level,
      image_url: c.image_url,
    }));

    const { data: insertedRows, error: articleError } = await client
      .from('knowledge_encyclopedia')
      .insert(payloadArticles)
      .select('id, title');

    if (articleError) {
      errors.push(`Lỗi chèn bài viết (Khối ${i} - ${i + chunk.length}): ${articleError.message}`);
      continue;
    }

    insertedArticlesCount += insertedRows?.length || 0;

    // Step 2: Prepare vocabulary payload linked to newly generated article IDs
    if (insertedRows && insertedRows.length > 0) {
      const vocabPayload: ArticleVocabularyItem[] = [];

      insertedRows.forEach((row, idx) => {
        const originalItem = chunk[idx];
        if (originalItem && originalItem.vocabulary && originalItem.vocabulary.length > 0) {
          originalItem.vocabulary.forEach((v) => {
            vocabPayload.push({
              article_id: row.id,
              word: v.word,
              ipa: v.ipa || `/${v.word.toLowerCase()}/`,
              meaning: v.meaning,
              example_sentence: v.example_sentence || '',
            });
          });
        }
      });

      // Chunked insert for vocabulary
      if (vocabPayload.length > 0) {
        for (let vIdx = 0; vIdx < vocabPayload.length; vIdx += VOCAB_BATCH_SIZE) {
          const vChunk = vocabPayload.slice(vIdx, vIdx + VOCAB_BATCH_SIZE);
          const { error: vocabError } = await client
            .from('article_vocabulary')
            .insert(vChunk);

          if (vocabError) {
            errors.push(`Lỗi chèn từ vựng bài viết: ${vocabError.message}`);
          } else {
            insertedVocabCount += vChunk.length;
          }
        }
      }
    }

    // Small delay to prevent network congestion on free tier
    await new Promise((r) => setTimeout(r, 200));
  }

  notify('Hoàn tất toàn bộ tiến trình tải lên Supabase!', true);

  return {
    success: errors.length === 0,
    insertedArticles: insertedArticlesCount,
    insertedVocabulary: insertedVocabCount,
    errors,
  };
}

/**
 * Sample JSON content generator for instant download & testing
 */
export function generateSampleEncyclopediaJSON(): string {
  const sample = [
    {
      title: 'The James Webb Space Telescope and Cosmic Origins',
      content_english:
        'The James Webb Space Telescope is the premier observatory of the next decade, serving thousands of astronomers worldwide. Orbiting the Sun around the second Lagrange point, this interstellar telescope observes distant galaxies and stars born shortly after the Big Bang. Its infrared cameras can pierce through thick cosmic dust clouds, allowing scientists to comprehend the unprecedented formation of early planets and solar systems.',
      content_vietnamese:
        'Kính viễn vọng không gian James Webb là đài quan sát hàng đầu của thập kỷ tới, phục vụ hàng nghìn nhà thiên văn học trên toàn thế giới. Quỹ đạo quanh Mặt trời tại điểm Lagrange thứ hai, kính viễn vọng quan sát các thiên hà và ngôi sao xa xôi sinh ra ngay sau Vụ Nổ Lớn. Máy ảnh hồng ngoại có thể xuyên qua các đám mây bụi vũ trụ dày đặc, cho phép các nhà khoa học hiểu được sự hình thành chưa từng có của các hành tinh sơ khai và hệ mặt trời.',
      category: 'Khoa học Vũ trụ',
      level: 'Advanced',
      image_url:
        'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80',
      vocabulary: [
        {
          word: 'interstellar',
          ipa: '/ˌɪntəˈstelə(r)/',
          meaning: 'Giữa các vì sao, liên sao',
          example_sentence: 'The spacecraft embarked on an interstellar voyage.',
        },
        {
          word: 'unprecedented',
          ipa: '/ʌnˈpresɪdentɪd/',
          meaning: 'Chưa từng có tiền lệ, phi thường',
          example_sentence: 'The telescope captured images with unprecedented clarity.',
        },
        {
          word: 'comprehend',
          ipa: '/ˌkɒmprɪˈhend/',
          meaning: 'Lĩnh hội, thấu hiểu sâu sắc',
          example_sentence: 'Scientists seek to comprehend the origin of galaxies.',
        },
      ],
    },
    {
      title: 'Mars Exploration: The Quest for Ancient Water',
      content_english:
        'For decades, scientists have studied Mars to discover whether the red planet once harbored liquid water and microbial life. Rovers equipped with spectrometers have analyzed Martian soil and rock layers, revealing dry river valleys and sedimentary deposits. Future astronaut missions plan to synthesize breathable oxygen directly from the thin atmosphere.',
      content_vietnamese:
        'Trong nhiều thập kỷ, các nhà khoa học đã nghiên cứu sao Hỏa để khám phá liệu hành tinh đỏ này từng có nước lỏng và sự sống vi sinh vật hay không. Các tàu thám hiểm được trang bị máy quang phổ đã phân tích các lớp đất và đá của sao Hỏa, để lộ những thung lũng sông khô cằn và các trầm tích. Các sứ mệnh phi hành gia trong tương lai dự kiến tổng hợp oxy thở trực tiếp từ bầu khí quyển loãng.',
      category: 'Khoa học Vũ trụ',
      level: 'Intermediate',
      image_url:
        'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80',
      vocabulary: [
        {
          word: 'spectrometer',
          ipa: '/spekˈtrɒmɪtə(r)/',
          meaning: 'Máy quang phổ phân tích',
          example_sentence: 'The rover carries a compact laser spectrometer.',
        },
        {
          word: 'synthesize',
          ipa: '/ˈsɪnθəsaɪz/',
          meaning: 'Tổng hợp hóa học, tạo ra',
          example_sentence: 'Devices can synthesize oxygen from carbon dioxide.',
        },
      ],
    },
    {
      title: 'The Mediterranean Diet and Cardiovascular Health',
      content_english:
        'The Mediterranean diet emphasizes nutritious whole grains, extra virgin olive oil, vegetables, and lean fish. Clinical research suggests this dietary pattern lowers cardiovascular risk and enhances cellular longevity through antioxidant compounds.',
      content_vietnamese:
        'Chế độ ăn Địa Trung Hải chú trọng ngũ cốc nguyên hạt giàu dinh dưỡng, dầu ô liu nguyên chất, rau củ và cá tươi. Nghiên cứu lâm sàng chỉ ra rằng thói quen này giúp giảm nguy cơ tim mạch và tăng cường tuổi thọ tế bào nhờ các hợp chất chống oxy hóa.',
      category: 'Sức khỏe & Y học',
      level: 'Intermediate',
      image_url:
        'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=800&q=80',
      vocabulary: [
        {
          word: 'cardiovascular',
          ipa: '/ˌkɑːdiəʊˈvæskjələ(r)/',
          meaning: 'Thuộc về tim mạch',
          example_sentence: 'Regular aerobic workouts maintain cardiovascular stamina.',
        },
        {
          word: 'longevity',
          ipa: '/lɒnˈdʒevəti/',
          meaning: 'Tuổi thọ cao, sự sống lâu',
          example_sentence: 'Balanced nutrition is a key pillar of human longevity.',
        },
      ],
    },
  ];

  return JSON.stringify(sample, null, 2);
}

/**
 * Sample CSV content generator for instant download & testing
 */
export function generateSampleEncyclopediaCSV(): string {
  return `title,content_english,content_vietnamese,category,level,image_url,vocabulary
"The Discovery of Exoplanets in Deep Space","Astronomers have confirmed thousands of exoplanets orbiting distant stars beyond our solar system. Using transit photometry, space observatories measure subtle dips in starlight to calculate planetary mass and orbital trajectory.","Các nhà thiên văn học đã xác nhận hàng nghìn ngoại hành tinh quay quanh các ngôi sao xa xôi bên ngoài hệ mặt trời. Sử dụng phương pháp trắc quang quá cảnh, các đài quan sát không gian đo lường mức độ suy giảm ánh sáng sao để tính toán khối lượng và quỹ đạo hành tinh.","Khoa học Vũ trụ","Advanced","https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=800&q=80","exoplanet:/ˈeksəʊplænɪt/:Ngoại hành tinh ngoài hệ mặt trời:The Kepler mission discovered numerous exoplanets.;photometry:/fəʊˈtɒmətri/:Phép đo cường độ ánh sáng:Transit photometry detects planets as they cross stars."
"The Daily Habits of High Performers","Consistent morning routines, mindful meditation, and regular physical workouts stimulate cognitive agility and prevent occupational burnout.","Thói quen buổi sáng nhất quán, thiền định chánh niệm và tập thể dục đều đặn kích thích sự linh hoạt nhận thức và ngăn chặn tình trạng kiệt sức trong công việc.","Kiến thức Đời sống","Intermediate","https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80","burnout:/ˈbɜːnaʊt/:Tình trạng kiệt sức do áp lực công việc:Proper rest prevents chronic burnout.;cognitive:/ˈkɒɡnətɪv/:Thuộc về nhận thức và tư duy:Mental puzzles improve cognitive faculties."`;
}

/**
 * The complete SQL script for creating tables, foreign keys, indexes, and RLS
 */
export const SUPABASE_SQL_SCHEMA = `-- =========================================================================
-- KIẾN TRÚC DỮ LIỆU BÁCH KHOA TOÀN THƯ & TỪ VỰNG TRÊN SUPABASE (POSTGRESQL)
-- Đậu Language - Bulk Content Importer Schema
-- =========================================================================

-- 1. Bảng knowledge_encyclopedia: Lưu các bài viết bách khoa
CREATE TABLE IF NOT EXISTS public.knowledge_encyclopedia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content_english TEXT NOT NULL,
    content_vietnamese TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Kiến thức Đời sống',
    level TEXT NOT NULL DEFAULT 'Intermediate', -- 'Beginner', 'Intermediate', 'Advanced'
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Bảng article_vocabulary: Lưu các từ vựng cốt lõi bóc tách từ bài viết
CREATE TABLE IF NOT EXISTS public.article_vocabulary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id UUID NOT NULL REFERENCES public.knowledge_encyclopedia(id) ON DELETE CASCADE,
    word TEXT NOT NULL,
    ipa TEXT,
    meaning TEXT NOT NULL,
    example_sentence TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Tạo Indexes tối ưu hóa tốc độ truy vấn bài viết & từ vựng
CREATE INDEX IF NOT EXISTS idx_encyclopedia_category ON public.knowledge_encyclopedia(category);
CREATE INDEX IF NOT EXISTS idx_encyclopedia_level ON public.knowledge_encyclopedia(level);
CREATE INDEX IF NOT EXISTS idx_encyclopedia_created_at ON public.knowledge_encyclopedia(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vocabulary_article_id ON public.article_vocabulary(article_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_word ON public.article_vocabulary(word);

-- 4. Bật Row Level Security (RLS) để bảo vệ dữ liệu
ALTER TABLE public.knowledge_encyclopedia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_vocabulary ENABLE ROW LEVEL SECURITY;

-- 5. Tạo Policies: Cho phép mọi người (Anonymous/Students) đọc bài viết & từ vựng
CREATE POLICY "Public Read Access for Encyclopedia"
    ON public.knowledge_encyclopedia
    FOR SELECT
    USING (true);

CREATE POLICY "Public Read Access for Vocabulary"
    ON public.article_vocabulary
    FOR SELECT
    USING (true);

-- 6. Tạo Policies: Cho phép Anon/Authenticated Insert & Update bài viết (hỗ trợ Bulk Importer)
CREATE POLICY "Allow Insert for Encyclopedia"
    ON public.knowledge_encyclopedia
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow Insert for Vocabulary"
    ON public.article_vocabulary
    FOR INSERT
    WITH CHECK (true);
`;
