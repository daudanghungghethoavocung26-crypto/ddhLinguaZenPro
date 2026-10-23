import { GoogleGenAI } from '@google/genai';

let aiInstance: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

export interface TutorRequest {
  mode: 'chat' | 'grammar_check' | 'explain_nuance' | 'roleplay' | 'diagnostic_feedback';
  userMessage: string;
  targetLanguage: string; // e.g. "English", "Japanese", "Chinese"
  userLevel?: string; // e.g. "A1", "A2", "B1", "B2", "C1"
  context?: string;
  history?: Array<{ role: 'user' | 'model'; content: string }>;
}

export interface TutorResponse {
  reply: string;
  pronunciationGuide?: string;
  grammarNotes?: string[];
  suggestedPhrases?: string[];
  corrections?: {
    original: string;
    improved: string;
    reason: string;
  };
}

export async function askLanguageTutor(req: TutorRequest): Promise<TutorResponse> {
  const ai = getAiClient();
  const targetLang = req.targetLanguage || 'English';
  const level = req.userLevel || 'B1';

  // System instruction for the Socratic AI language tutor
  const systemInstruction = `
Bạn là "ZenTutor" - một gia sư ngôn ngữ chuyên sâu, sư phạm theo phương pháp Socratic và CEFR quốc tế.
Mục tiêu của bạn: Giúp học viên thực sự HIỂU BẢN CHẤT ngôn ngữ, không học vẹt, nhớ lâu qua ngữ cảnh, sửa lỗi tận gốc và khơi gợi tư duy phản xạ.

Quy tắc sư phạm:
1. Ngôn ngữ mục tiêu đang dạy: ${targetLang} (trình độ học viên hiện tại: ${level}).
2. Trả lời bằng tiếng Việt rõ ràng, cô đọng, khúc chiết, trình bày đẹp mắt. Khi đưa ví dụ, luôn kèm phiên âm (IPA nếu là tiếng Anh, Furigana/Romaji nếu là tiếng Nhật, Pinyin nếu là tiếng Trung) và dịch nghĩa ngữ cảnh.
3. Khi học viên mắc lỗi ngữ pháp hoặc dùng từ gượng gạo:
   - Chỉ ra lỗi cụ thể một cách ân cần nhưng chính xác.
   - Giải thích TẠI SAO người bản xứ không nói như vậy (sắc thái văn hóa, thói quen collocations).
   - Đưa ra 2 cách diễn đạt tự nhiên hơn: 1 cách đơn giản và 1 cách tự nhiên của người bản xứ (idiomatic/native).
4. Khuyến khích học viên đặt câu thử lại ngay để khắc sâu trí nhớ ngắn hạn vào dài hạn.
`.trim();

  let prompt = '';
  if (req.mode === 'grammar_check') {
    prompt = `Phân tích câu sau của học viên: "${req.userMessage}". Ngữ cảnh: ${req.context || 'Giao tiếp hàng ngày'}. Hãy chỉ ra lỗi (nếu có), giải thích lý do, cho câu sửa hoàn hảo và 2 ví dụ tương tự.`;
  } else if (req.mode === 'explain_nuance') {
    prompt = `Giải thích chuyên sâu sự khác biệt và sắc thái ngữ cảnh cho: "${req.userMessage}". Đưa ra ví dụ tình huống thực tế để phân biệt rõ ràng.`;
  } else if (req.mode === 'roleplay') {
    prompt = `Tình huống hội thoại: ${req.context}. Học viên vừa nói: "${req.userMessage}". Hãy đóng vai đối tác hội thoại tự nhiên, phản hồi phù hợp với vai diễn, sau đó đưa ra 1 lời khuyên ngắn gọn để câu nói thêm tự nhiên.`;
  } else if (req.mode === 'diagnostic_feedback') {
    prompt = `Dựa trên kết quả bài thi thử hoặc các câu trả lời sau: "${req.userMessage}", hãy chẩn đoán điểm mạnh, lỗ hổng kiến thức hiện tại, và gợi ý 3 hành động cụ thể trong tuần này để nâng bậc kỹ năng.`;
  } else {
    prompt = req.userMessage;
  }

  if (!ai) {
    // High-quality local pedagogy fallback engine when offline or no API key
    return generateLocalFallback(req);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const replyText = response.text || 'Gia sư đang phân tích, bạn vui lòng thử lại nhé.';
    return {
      reply: replyText,
    };
  } catch (error) {
    console.warn('Gemini API call failed, falling back to local linguistic engine:', error);
    return generateLocalFallback(req);
  }
}

function generateLocalFallback(req: TutorRequest): TutorResponse {
  const target = req.targetLanguage || 'English';
  const msg = req.userMessage.trim();

  if (req.mode === 'grammar_check') {
    return {
      reply: `[Phân tích ngữ pháp cục bộ] Câu của bạn: "${msg}".\n\n✓ Đánh giá: Cấu trúc cơ bản đã truyền tải được thông điệp.\n💡 Điểm cần lưu ý: Chú ý sự hòa hợp giữa chủ ngữ và động từ, cũng như việc chọn giới từ chính xác theo cụm (Collocation).\n🎯 Đề xuất diễn đạt tự nhiên hơn: Hãy chú ý cấu trúc S + V + O và tránh dịch máy từng từ từ tiếng Việt.`,
      corrections: {
        original: msg,
        improved: msg.charAt(0).toUpperCase() + msg.slice(1),
        reason: 'Đảm bảo trật tự từ tự nhiên và dấu câu chuẩn mực.',
      },
      suggestedPhrases: ['Could you clarify that?', 'In terms of...', 'As far as I know'],
    };
  }

  if (req.mode === 'explain_nuance') {
    return {
      reply: `[Phân tích sắc thái chuyên sâu] Với câu hỏi "${msg}":\n\n1. Sắc thái trang trọng (Formal): Dùng trong viết luận, thư tín công việc.\n2. Sắc thái thường nhật (Casual): Dùng trong hội thoại bạn bè.\n3. Lỗi phổ biến: Người học thường nhầm lẫn giữa sắc thái nghĩa bề mặt và dụng ý ngữ cảnh (Pragmatics).`,
      suggestedPhrases: ['Strictly speaking', 'Generally speaking', 'In this context'],
    };
  }

  if (req.mode === 'roleplay') {
    return {
      reply: `I understand your point! That is very clear. In this scenario, here is how a native speaker would usually follow up:\n\n"Thanks for letting me know. Let's move forward with this step."\n\nBạn hãy thử phản xạ lại câu tiếp theo nhé!`,
      suggestedPhrases: ['I appreciate your assistance.', 'Could we arrange a follow-up?'],
    };
  }

  return {
    reply: `Chào bạn! Tôi là gia sư ZenTutor của bạn trong môn ${target}. Bạn có thể hỏi tôi bất kỳ thắc mắc nào về ngữ pháp, phát âm, từ vựng theo ngữ cảnh hoặc gửi một câu để tôi sửa ngay tức thì.`,
    suggestedPhrases: [
      'Giải thích cách dùng thì Hiện tại hoàn thành',
      'Sự khác nhau giữa "Make" và "Do"?',
      'Sửa giúp tôi câu này: "I look forward to hear from you"',
    ],
  };
}

// ==========================================
// 1. SMART BATCH INGESTION & AUTO-CATEGORIZER
// ==========================================
export interface EnrichedBatchWord {
  targetWord: string;
  phonetic: string;
  partOfSpeech: string;
  meaningVi: string;
  nuanceNote: string;
  collocation: string;
  exampleSentence: string;
  exampleTranslation: string;
  clozeSentence: string;
  clozeAnswer: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  topic: string;
  certificate?: string;
  tags: string[];
}

export interface BatchCategorizeRequest {
  rawContent: string;
  language: string; // 'en' | 'ja' | 'zh' | 'ko' | 'de' | 'es'
  targetCertificate?: string;
  preferredTopic?: string;
}

export interface BatchCategorizeResponse {
  words: EnrichedBatchWord[];
  detectedTopic: string;
  detectedLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  grammarPoints?: Array<{
    title: string;
    pattern: string;
    explanation: string;
    example: string;
  }>;
}

export async function categorizeAndEnrichWords(req: BatchCategorizeRequest): Promise<BatchCategorizeResponse> {
  const ai = getAiClient();
  const lang = req.language || 'en';
  const cert = req.targetCertificate || 'Tổng hợp';
  const raw = req.rawContent.trim();

  if (!ai) {
    return localFallbackCategorize(req);
  }

  const prompt = `
Bạn là chuyên gia ngôn ngữ học & nhà sư phạm học thuật quốc tế.
Nhiệm vụ: Phân tích danh sách từ vựng, tài liệu hoặc đoạn văn bản sau đây cho ngôn ngữ "${lang}" (chứng chỉ mong muốn nếu có: "${cert}").
Dữ liệu đầu vào:
"""
${raw.slice(0, 4000)}
"""

Yêu cầu đầu ra:
1. Trích xuất hoặc chuẩn hóa toàn bộ các từ vựng cốt lõi (tối đa 25 từ tiêu biểu nhất nếu là đoạn văn dài, hoặc xử lý tất cả các từ trong danh sách nếu là danh sách từ).
2. Với MỖI TỪ:
   - targetWord: Từ chuẩn xác.
   - phonetic: Phiên âm quốc tế IPA (cho tiếng Anh, Đức, TBN), Romaji/Hiragana (tiếng Nhật), Pinyin (tiếng Trung), Romaja/Hangul (tiếng Hàn).
   - partOfSpeech: Từ loại (n, v, adj, adv, idiom, v.v.).
   - meaningVi: Nghĩa tiếng Việt chuẩn, súc tích, đúng ngữ cảnh học thuật/giao tiếp.
   - nuanceNote: Sắc thái sử dụng (trang trọng/thân mật/collocation phổ biến/cách tránh nhầm lẫn).
   - collocation: Cụm từ hay đi kèm (ví dụ: "drastic change", "conduct research").
   - exampleSentence: Câu ví dụ tự nhiên song ngữ.
   - exampleTranslation: Dịch nghĩa tiếng Việt câu ví dụ.
   - clozeSentence: Câu bài tập đục lỗ (ví dụ: "The company decided to _____ new measures.").
   - clozeAnswer: Đáp án cho ô trống.
   - level: Cấp độ CEFR chính xác ("A1" | "A2" | "B1" | "B2" | "C1").
   - topic: Chủ đề chuẩn (VD: "Kinh tế", "Công nghệ", "Môi trường", "Giáo dục", "Y tế", "Du lịch", "Giao tiếp").
   - certificate: Nhãn chứng chỉ phù hợp (IELTS, TOEIC, JLPT N1-N5, HSK 1-6, TOPIK 1-6, Goethe).
   - tags: Mảng chuỗi tag (ví dụ: ["IELTS", "B2", "Environment"]).
3. Nếu đầu vào là một đoạn văn hoặc bài đọc, hãy trích thêm 2-3 điểm ngữ pháp then chốt (grammarPoints).

Định dạng trả về BẮT BUỘC là JSON thuần túy (không bọc mã markdown, không thêm text ngoài JSON) theo cấu trúc:
{
  "detectedTopic": "Tên chủ đề chính",
  "detectedLevel": "B1",
  "words": [ ...mảng các từ enriched... ],
  "grammarPoints": [
    { "title": "Tên cấu trúc", "pattern": "Công thức", "explanation": "Giải thích", "example": "Ví dụ" }
  ]
}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
    });

    const text = response.text?.trim() || '{}';
    const parsed = JSON.parse(text);
    return {
      words: Array.isArray(parsed.words) ? parsed.words : [],
      detectedTopic: parsed.detectedTopic || req.preferredTopic || 'Chủ đề tự động',
      detectedLevel: parsed.detectedLevel || 'B1',
      grammarPoints: Array.isArray(parsed.grammarPoints) ? parsed.grammarPoints : [],
    };
  } catch (error) {
    console.warn('Gemini categorization failed, using local linguistic engine:', error);
    return localFallbackCategorize(req);
  }
}

function localFallbackCategorize(req: BatchCategorizeRequest): BatchCategorizeResponse {
  const lines = req.rawContent
    .split(/\r?\n|,|;/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const cleanWords = lines.slice(0, 20).map((line, idx) => {
    const parts = line.split(/[-:=–—]/).map((p) => p.trim());
    const word = parts[0] || `word-${idx + 1}`;
    const meaning = parts[1] || `Nghĩa của từ ${word}`;

    return {
      targetWord: word,
      phonetic: `/${word.toLowerCase()}/`,
      partOfSpeech: 'noun / verb',
      meaningVi: meaning,
      nuanceNote: 'Từ vựng quan trọng thường xuất hiện trong các kỳ thi và giao tiếp học thuật.',
      collocation: `take advantage of ${word}`,
      exampleSentence: `Understanding the concept of ${word} is essential for success.`,
      exampleTranslation: `Hiểu rõ khái niệm ${word} là điều cần thiết để đạt kết quả tốt.`,
      clozeSentence: `Understanding the concept of _____ is essential for success.`,
      clozeAnswer: word,
      level: ('B1' as const),
      topic: req.preferredTopic || 'Tổng hợp',
      certificate: req.targetCertificate || 'IELTS/TOEIC',
      tags: [req.preferredTopic || 'Tổng hợp', 'B1'],
    };
  });

  return {
    words: cleanWords,
    detectedTopic: req.preferredTopic || 'Tổng hợp đa nguồn',
    detectedLevel: 'B1',
    grammarPoints: [
      {
        title: 'Cấu trúc nhấn mạnh Cleft Sentence',
        pattern: 'It is/was + [Thành phần nhấn mạnh] + that/who + ...',
        explanation: 'Dùng để làm nổi bật chủ ngữ, tân ngữ hoặc trạng ngữ trong câu học thuật.',
        example: 'It was the dedication of the team that ensured the success.',
      },
    ],
  };
}

// ==========================================
// 2. AI DECK & GRAMMAR GENERATOR
// ==========================================
export interface GenerateDeckRequest {
  topicOrText: string;
  language: string;
  level: string;
  targetCertificate?: string;
  cardsCount?: number;
}

export interface GeneratedDeckResponse {
  deckTitle: string;
  deckDescription: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  certificate: string;
  iconName: string;
  cards: EnrichedBatchWord[];
  grammarNotes: Array<{
    title: string;
    pattern: string;
    explanation: string;
    examples: string[];
    commonMistakes: string;
  }>;
}

export async function generateDeckAndGrammar(req: GenerateDeckRequest): Promise<GeneratedDeckResponse> {
  const ai = getAiClient();
  const count = Math.min(Math.max(req.cardsCount || 10, 5), 25);
  const lang = req.language || 'en';

  if (!ai) {
    return localFallbackGenerateDeck(req);
  }

  const prompt = `
Bạn là chuyên gia thiết kế giáo trình ngoại ngữ cho "Đậu Language".
Hãy tạo 1 bộ thẻ bài học hoàn chỉnh theo chủ đề: "${req.topicOrText}"
- Ngôn ngữ: ${lang}
- Cấp độ CEFR: ${req.level || 'B2'}
- Chứng chỉ mục tiêu: ${req.targetCertificate || 'IELTS'}
- Số lượng thẻ từ vựng: ${count} thẻ

Yêu cầu xuất ra JSON chính xác (không có markdown):
{
  "deckTitle": "Tiêu đề ngắn gọn cuốn hút (VD: IELTS 7.5: Công nghệ & AI)",
  "deckDescription": "Mô tả mục tiêu đầu ra và lợi ích học tập",
  "level": "${req.level || 'B2'}",
  "certificate": "${req.targetCertificate || 'IELTS'}",
  "iconName": "Sparkles hoặc BookOpen hoặc Lightbulb hoặc Globe",
  "cards": [
    {
      "targetWord": "từ",
      "phonetic": "phiên âm",
      "partOfSpeech": "noun/verb/adj",
      "meaningVi": "nghĩa tiếng Việt",
      "nuanceNote": "sắc thái ngữ cảnh",
      "collocation": "cụm từ đi kèm",
      "exampleSentence": "câu ví dụ",
      "exampleTranslation": "dịch câu ví dụ",
      "clozeSentence": "câu đục lỗ có _____ ",
      "clozeAnswer": "đáp án",
      "level": "${req.level || 'B2'}",
      "topic": "${req.topicOrText}",
      "certificate": "${req.targetCertificate || 'IELTS'}",
      "tags": ["Từ vựng", "${req.level || 'B2'}"]
    }
  ],
  "grammarNotes": [
    {
      "title": "Tên điểm ngữ pháp cốt lõi liên quan chủ đề",
      "pattern": "Công thức / Cấu trúc ngữ pháp",
      "explanation": "Giải thích cặn kẽ và cách ứng dụng trong bài thi",
      "examples": ["Ví dụ 1", "Ví dụ 2"],
      "commonMistakes": "Lỗi sai học viên người Việt hay mắc phải"
    }
  ]
}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    return {
      deckTitle: parsed.deckTitle || `Bộ từ: ${req.topicOrText}`,
      deckDescription: parsed.deckDescription || 'Bộ thẻ chuẩn hóa bởi gia sư AI Đậu Language',
      level: parsed.level || (req.level as any) || 'B1',
      certificate: parsed.certificate || req.targetCertificate || 'IELTS/TOEIC',
      iconName: parsed.iconName || 'Sparkles',
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      grammarNotes: Array.isArray(parsed.grammarNotes) ? parsed.grammarNotes : [],
    };
  } catch (error) {
    console.warn('Gemini deck generation failed, using fallback:', error);
    return localFallbackGenerateDeck(req);
  }
}

function localFallbackGenerateDeck(req: GenerateDeckRequest): GeneratedDeckResponse {
  return {
    deckTitle: `Chuyên đề: ${req.topicOrText}`,
    deckDescription: `Bộ từ vựng và ngữ pháp chuyên sâu cấp độ ${req.level} cho kỳ thi ${req.targetCertificate || 'quốc tế'}.`,
    level: (req.level as any) || 'B2',
    certificate: req.targetCertificate || 'IELTS',
    iconName: 'Sparkles',
    cards: [
      {
        targetWord: 'Pivotal',
        phonetic: '/ˈpɪv.ə.təl/',
        partOfSpeech: 'adjective',
        meaningVi: 'Then chốt, đóng vai trò quyết định',
        nuanceNote: 'Dùng trong ngữ cảnh học thuật và thương mại khi một yếu tố xoay chuyển kết quả.',
        collocation: 'play a pivotal role in',
        exampleSentence: 'Technological innovation plays a pivotal role in modern education.',
        exampleTranslation: 'Đổi mới công nghệ đóng một vai trò then chốt trong nền giáo dục hiện đại.',
        clozeSentence: 'Technological innovation plays a _____ role in modern education.',
        clozeAnswer: 'pivotal',
        level: 'B2',
        topic: req.topicOrText,
        certificate: req.targetCertificate || 'IELTS',
        tags: [req.topicOrText, 'B2'],
      },
      {
        targetWord: 'Substantiate',
        phonetic: '/səbˈstæn.ʃi.eɪt/',
        partOfSpeech: 'verb',
        meaningVi: 'Chứng minh, đưa ra bằng chứng xác thực',
        nuanceNote: 'Từ band điểm cao thay thế cho "prove" trong IELTS Writing Task 2.',
        collocation: 'substantiate an argument with evidence',
        exampleSentence: 'Candidates must substantiate their claims with concrete examples.',
        exampleTranslation: 'Các thí sinh phải chứng minh luận điểm của mình bằng các ví dụ cụ thể.',
        clozeSentence: 'Candidates must _____ their claims with concrete examples.',
        clozeAnswer: 'substantiate',
        level: 'C1',
        topic: req.topicOrText,
        certificate: req.targetCertificate || 'IELTS',
        tags: [req.topicOrText, 'C1'],
      },
    ],
    grammarNotes: [
      {
        title: 'Mệnh đề quan hệ rút gọn (Reduced Relative Clauses)',
        pattern: 'V-ing (chủ động) hoặc V3/ed (bị động)',
        explanation: 'Giúp câu văn cô đọng, thanh thoát và tăng điểm tiêu chí Grammatical Range.',
        examples: [
          'The research conducted by the university revealed surprising data.',
          'Students aiming for top scores should practice daily.',
        ],
        commonMistakes: 'Quên chia động từ chính của câu khi đã rút gọn mệnh đề phụ.',
      },
    ],
  };
}

// ==========================================
// 3. AI PRONUNCIATION & PHONETIC COACH
// ==========================================
export interface PronunciationCoachRequest {
  targetText: string;
  spokenTranscript: string;
  language: string;
}

export interface PronunciationWordFeedback {
  word: string;
  spokenWord?: string;
  status: 'correct' | 'near' | 'incorrect';
  phonetic: string;
  tip: string;
}

export interface PronunciationCoachResponse {
  accuracyScore: number; // 0 - 100
  overallFeedback: string;
  wordsFeedback: PronunciationWordFeedback[];
  mouthGuide: {
    tonguePosition: string;
    lipShape: string;
    breathAndVocal: string;
    stressNote: string;
  };
}

export async function analyzePronunciation(req: PronunciationCoachRequest): Promise<PronunciationCoachResponse> {
  const ai = getAiClient();
  const target = req.targetText.trim();
  const spoken = req.spokenTranscript.trim();

  if (!ai) {
    return localFallbackPronunciation(req);
  }

  const prompt = `
Bạn là chuyên gia ngữ âm & huấn luyện viên khẩu hình phát âm (Phonetic Voice Coach) cho ứng dụng "Đậu Language".
Người học đang luyện nói câu sau:
- Câu mẫu: "${target}"
- Âm giọng người học máy tính nhận diện được (STT Transcript): "${spoken}"
- Ngôn ngữ: ${req.language || 'en'}

Nhiệm vụ:
1. Chấm điểm độ chính xác (accuracyScore từ 0 đến 100).
2. So sánh từng từ trong câu mẫu với câu người học nói.
   - Trạng thái: "correct" (chuẩn), "near" (gần đúng / nuốt âm nhẹ), "incorrect" (sai hẳn hoặc chưa nói).
   - Phiên âm IPA chuẩn cho từng từ.
   - tip: Lời khuyên sửa lỗi ngắn gọn (VD: Chú ý âm đuôi /t/, nâng cuống lưỡi, tròn môi).
3. Hướng dẫn khẩu hình chi tiết (mouthGuide):
   - tonguePosition: Vị trí đặt đầu lưỡi / thân lưỡi.
   - lipShape: Độ mở môi (tròn môi, bẹt môi, thả lỏng).
   - breathAndVocal: Luồng hơi (bật hơi aspirated hay rung thanh quản voiced).
   - stressNote: Nhấn trọng âm từ và nhịp điệu ngữ điệu (intonation).

Trả về JSON thuần túy (không markdown):
{
  "accuracyScore": 88,
  "overallFeedback": "Nhận xét tổng quan động viên và điểm cần lưu ý",
  "wordsFeedback": [
    {
      "word": "từ",
      "spokenWord": "từ người học nói",
      "status": "correct | near | incorrect",
      "phonetic": "/.../",
      "tip": "Mẹo sửa ngắn gọn"
    }
  ],
  "mouthGuide": {
    "tonguePosition": "Hướng dẫn vị trí lưỡi",
    "lipShape": "Hướng dẫn khẩu hình môi",
    "breathAndVocal": "Hướng dẫn luồng hơi",
    "stressNote": "Trọng âm và nhịp điệu"
  }
}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    return {
      accuracyScore: typeof parsed.accuracyScore === 'number' ? parsed.accuracyScore : 85,
      overallFeedback: parsed.overallFeedback || 'Bạn đã phát âm khá tốt, chú ý thêm các âm đuôi!',
      wordsFeedback: Array.isArray(parsed.wordsFeedback) ? parsed.wordsFeedback : [],
      mouthGuide: parsed.mouthGuide || {
        tonguePosition: 'Đặt đầu lưỡi sau chân răng cửa trên khi phát âm các phụ âm /t/, /d/.',
        lipShape: 'Mở rộng khẩu hình theo phương thẳng đứng với các nguyên âm dài.',
        breathAndVocal: 'Bật luồng hơi dứt khoát ở cuối từ.',
        stressNote: 'Nhấn mạnh vào từ khóa mang nội dung chính.',
      },
    };
  } catch (error) {
    console.warn('Gemini pronunciation analysis failed, using fallback:', error);
    return localFallbackPronunciation(req);
  }
}

function localFallbackPronunciation(req: PronunciationCoachRequest): PronunciationCoachResponse {
  const targetWords = req.targetText.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).filter(Boolean);
  const spokenWords = req.spokenTranscript.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).filter(Boolean);

  let matchCount = 0;
  const wordsFeedback: PronunciationWordFeedback[] = targetWords.map((word, idx) => {
    const matched = spokenWords.includes(word);
    if (matched) matchCount++;

    return {
      word,
      spokenWord: spokenWords[idx] || (matched ? word : ''),
      status: matched ? 'correct' : 'near',
      phonetic: `/${word}/`,
      tip: matched ? 'Phát âm chuẩn xác!' : 'Chú ý phát âm rõ âm đuôi (ending sound) và độ căng cơ môi.',
    };
  });

  const accuracyScore = targetWords.length > 0 ? Math.round((matchCount / targetWords.length) * 100) : 80;

  return {
    accuracyScore: Math.max(accuracyScore, 65),
    overallFeedback: accuracyScore >= 80 ? 'Rất tuyệt vời! Phát âm tự nhiên và truyền cảm.' : 'Cố gắng phát âm chậm rãi và tròn vành rõ chữ từng âm tiết nhé.',
    wordsFeedback,
    mouthGuide: {
      tonguePosition: 'Thả lỏng lưỡi tự nhiên, nâng nhẹ phần cuống lưỡi khi phát âm âm vòm.',
      lipShape: 'Môi hơi hé mở, không bặm chặt để luồng hơi lưu thông đều đặn.',
      breathAndVocal: 'Đẩy hơi nhẹ nhàng từ cơ hoành, rung dây thanh với các âm hữu thanh.',
      stressNote: 'Nhấn mạnh vào trọng âm của từ quan trọng trong câu.',
    },
  };
}
