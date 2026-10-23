import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  HelpCircle,
  Lightbulb,
  Send,
  Sparkles,
  User,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { ChatMessage } from '../../types/index.ts';
import { speakText } from '../../utils/speech.ts';

export const SocraticTutorView: React.FC = () => {
  const { userProfile, selectedLanguage, recordStudyMinutes } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'tutor',
      text: `Xin chào ${userProfile.name}! Tôi là ZenTutor — gia sư ngôn ngữ Socratic chuyên sâu của bạn.\n\nTôi ở đây để giúp bạn HIỂU BẢN CHẤT ngôn ngữ, không học vẹt. Bạn có thể:\n1. Gửi một câu bạn vừa viết để tôi chẩn đoán ngữ pháp & đề xuất cách nói chuẩn bản xứ.\n2. Hỏi về sự khác biệt sắc thái giữa các từ đồng nghĩa (ví dụ: "affect" vs "effect", "although" vs "despite").\n3. Yêu cầu giải thích cặn kẽ bất kỳ cấu trúc nào.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestedPhrases: [
        'Sửa giúp tôi: "I look forward to hear from you"',
        'Phân biệt "Make" và "Do"',
        'Khi nào dùng thì Quá khứ hoàn thành?',
        'Cách từ chối lịch sự trong email',
      ],
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'chat' | 'grammar_check' | 'explain_nuance'>('chat');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);
    recordStudyMinutes(2);

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          userMessage: text,
          targetLanguage: selectedLanguage === 'en' ? 'English' : selectedLanguage === 'ja' ? 'Japanese' : 'English',
          userLevel: userProfile.currentLevel,
        }),
      });

      if (!res.ok) {
        throw new Error('API server error');
      }

      const data = await res.json();
      const tutorMsg: ChatMessage = {
        id: `msg-${Date.now()}-tutor`,
        sender: 'tutor',
        text: data.reply || 'Gia sư đã ghi nhận câu hỏi của bạn.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        grammarFeedback: data.corrections,
        suggestedPhrases: data.suggestedPhrases,
      };

      setMessages((prev) => [...prev, tutorMsg]);
    } catch (err) {
      console.warn('Fallback tutor response used:', err);
      // Clean local pedagogic response if network request fails
      const fallbackMsg: ChatMessage = {
        id: `msg-${Date.now()}-fallback`,
        sender: 'tutor',
        text: `[Gia sư ZenTutor]: Tôi đã nhận được thắc mắc "${text}".\n\n💡 Lời khuyên sư phạm: Khi luyện tập ngoại ngữ, hãy luôn gắn câu vào một bối cảnh đời thực cụ thể thay vì dịch từng từ từ tiếng mẹ đẻ.\n\nBạn có muốn thử đặt một câu khác cùng cấu trúc này không?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 animate-fadeIn pb-12">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#1E2C52]">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#F7F8FF] flex items-center gap-2">
            <span>Gia Sư AI Socratic</span>
            <span className="text-xs font-semibold text-[#8057F5] bg-[#8057F5]/15 px-2.5 py-0.5 rounded-full border border-[#8057F5]/30">
              Chuyên Sâu 24/7
            </span>
          </h1>
          <p className="text-xs text-[#AAB6CC] mt-0.5">
            Giải đáp ngọn ngành thắc mắc ngữ pháp, sửa câu trực diện và phân tích sắc thái biểu đạt.
          </p>
        </div>

        {/* Mode selector pills */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-[#121B33] p-1 border border-[#1E2C52]">
          <button
            onClick={() => setMode('chat')}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              mode === 'chat'
                ? 'bg-[#8057F5] text-[#F7F8FF] shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
            }`}
          >
            Hỏi đáp tự do
          </button>
          <button
            onClick={() => setMode('grammar_check')}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              mode === 'grammar_check'
                ? 'bg-[#8057F5] text-[#F7F8FF] shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
            }`}
          >
            Ngữ pháp
          </button>
          <button
            onClick={() => setMode('explain_nuance')}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              mode === 'explain_nuance'
                ? 'bg-[#8057F5] text-[#F7F8FF] shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
            }`}
          >
            Sắc thái
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="min-h-[460px] max-h-[560px] overflow-y-auto space-y-4 rounded-3xl border border-[#1E2C52] bg-[#121B33] p-4 sm:p-6 shadow-xl">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${
              msg.sender === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.sender === 'tutor' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8057F5]/20 border border-[#8057F5]/30 text-[#8057F5] shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-md ${
                msg.sender === 'user'
                  ? 'gradient-hero-btn text-[#0B1020] font-medium'
                  : 'bg-[#0B1020] border border-[#1E2C52] text-[#F7F8FF]'
              }`}
            >
              <div className="whitespace-pre-wrap font-sans">{msg.text}</div>

              {/* Grammar correction highlight card if any */}
              {msg.grammarFeedback && (
                <div className="mt-3 rounded-xl bg-[#121B33] p-3 border border-[#1E2C52] text-xs space-y-1.5">
                  <div className="text-[#FF7A90]">
                    <span className="font-bold">Câu gốc:</span> {msg.grammarFeedback.original}
                  </div>
                  <div className="text-[#21C995] font-bold">
                    <span>Chuẩn bản xứ:</span> {msg.grammarFeedback.improved}
                  </div>
                  <div className="text-[#AAB6CC] text-[11px] italic">
                    Lý do: {msg.grammarFeedback.reason}
                  </div>
                </div>
              )}

              {/* Suggested Follow-up Questions */}
              {msg.suggestedPhrases && msg.suggestedPhrases.length > 0 && (
                <div className="mt-3 pt-2 border-t border-[#1E2C52] space-y-1.5">
                  <span className="text-[10px] font-bold text-[#7483A3] uppercase tracking-wider block">
                    Gợi ý câu hỏi đào sâu:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.suggestedPhrases.map((phrase, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(phrase)}
                        className="rounded-lg bg-[#172242] hover:bg-[#1E2C52] px-2.5 py-1 text-[11px] text-[#38D9F2] border border-[#1E2C52] transition cursor-pointer text-left"
                      >
                        {phrase}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-1 flex items-center justify-between text-[10px] text-[#7483A3]">
                <span>{msg.timestamp}</span>
                {msg.sender === 'tutor' && (
                  <button
                    onClick={() => speakText(msg.text.slice(0, 150), selectedLanguage)}
                    className="hover:text-[#38D9F2] transition p-0.5"
                    title="Nghe đọc mẫu"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {msg.sender === 'user' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#38D9F2]/20 border border-[#38D9F2]/30 text-[#38D9F2] shadow-sm">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8057F5]/20 text-[#8057F5]">
              <Bot className="w-4 h-4" />
            </div>
            <div className="rounded-2xl bg-[#0B1020] border border-[#1E2C52] px-4 py-3 text-xs text-[#38D9F2] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#38D9F2] animate-ping" />
              <span>Gia sư đang phân tích cú pháp & sắc thái ngữ cảnh...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2 rounded-2xl border border-[#1E2C52] bg-[#121B33] p-2 shadow-xl focus-within:border-[#8057F5]"
      >
        <input
          type="text"
          placeholder={
            mode === 'grammar_check'
              ? 'Dán câu tiếng Anh bạn muốn kiểm tra lỗi...'
              : mode === 'explain_nuance'
              ? 'Nhập 2 từ bạn muốn phân biệt sắc thái (vd: affect vs effect)...'
              : 'Đặt câu hỏi chuyên sâu về ngữ pháp, phát âm...'
          }
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 bg-transparent px-3 py-2 text-xs sm:text-sm text-[#F7F8FF] placeholder-[#7483A3] focus:outline-none"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-hero-btn text-[#0B1020] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-md"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
