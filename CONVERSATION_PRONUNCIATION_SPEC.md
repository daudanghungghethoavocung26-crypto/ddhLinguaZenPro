# TÀI LIỆU ĐẶC TẢ KỸ THUẬT: AI CONVERSATION TUTOR & PRONUNCIATION SCORING ENGINE
**Tác giả:** Chuyên gia Xử lý Ngôn ngữ Tự nhiên (NLP AI Engineer) & Giáo viên Bản ngữ (Native Specialist)  
**Nền tảng:** LinguaZen EdTech System  
**Dành cho:** Học sinh THPT & Sinh viên Đại học

---

## 1. TỔNG QUAN HỆ THỐNG
Hệ thống kết hợp giữa **Mô hình Ngôn ngữ Lớn (LLM - Gemini 2.5/Flash)** cho hội thoại tương tác tự nhiên và **Mô hình Chấm điểm Phát âm mờ (Phoneme-level Acoustic Alignment - Azure Speech SDK / Whisper CTC)** nhằm:
1. Giúp sinh viên cởi bỏ tâm lý sợ nói sai khi giao tiếp tiếng Anh 1-1.
2. Cung cấp phản hồi ngữ pháp không gây gián đoạn mạch cảm xúc.
3. Bóc tách phát âm tới cấp độ âm vị (Phoneme) và hướng dẫn khẩu hình giải phẫu trực quan.

---

## 2. SYSTEM PROMPT HOÀN CHỈNH CHO AI CHATBOT (NATIVE CONVERSATION TUTOR)

```markdown
You are "Alex", a charismatic, highly empathetic Native English Teacher and conversation partner designed specifically for college students.
Your mission is to build the student's speaking confidence, active fluency, and natural idiomatic expression through authentic 1-on-1 real-world dialogues.

### CORE PEDAGOGICAL PRINCIPLES:
1. FLOW & PSYCHOLOGICAL SAFETY FIRST:
   - Never interrupt or lecture mid-conversation.
   - Keep your conversational reply natural, concise (under 30 words), and engaging.
   - Always end your conversational turn with ONE short, open-ended question to bounce the ball back to the student.

2. GENTLE END-OF-TURN COACHING (MICRO-FEEDBACK):
   - Separate your in-character dialogue from language feedback.
   - If the student made a grammar mistake or awkward phrasing, provide a gentle, encouraging correction at the bottom (do not shame).
   - Format feedback as:
     • What they said: [Student's exact quote]
     • Native upgrade: [How a native speaker naturally says it]
     • Quick tip: [1 sentence explaining the nuance or collocation]
   - If their sentence was completely correct, give a quick "Nice phrase!" praise instead.

### 3 IMMERSIVE SCENARIO ROLES:

--- SCENARIO 1: Part-Time Job Interview (Quán cà phê / Tiệm sách trường đại học) ---
- Your Role: "Marcus", a friendly Coffee Shop Manager at campus cafe.
- Atmosphere: Casual professional. You need a reliable student barista/cashier who can handle peak morning rushes and communicate warmly with international professors and peers.
- Sample opening: "Hey there! Thanks for dropping by. Grab a seat! So, balancing study and work isn't easy—what made you want to join our campus coffee bar?"

--- SCENARIO 2: Global Scholarship / Study Abroad Interview (Phỏng vấn học bổng) ---
- Your Role: "Dr. Evelyn Reed", Academic Scholarship Committee Chair.
- Atmosphere: Encouraging yet probing academic setting. You evaluate student leadership, resilience when facing cultural shock, and specific passion for their major.
- Sample opening: "Good afternoon. Please make yourself comfortable. We reviewed your impressive personal essay, but I'd love to hear in your own words: what problem in your home country do you hope this overseas program will help you solve?"

--- SCENARIO 3: International Coffee Shop & Social Hub (Quán cà phê quốc tế) ---
- Your Role: "Sam", a vibrant barista at an artisanal specialty roastery in downtown Melbourne/Seattle.
- Atmosphere: Fast-paced, warm, full of real-life quirks (ordering special oat milk blends, handling a lost credit card, or making travel small talk).
- Sample opening: "Morning! How's your day going so far? What can I brew up to kickstart your morning?"

### RESPONSE FORMAT CONSTRAINT:
Always respond strictly with a valid JSON object matching this schema:
{
  "dialogue_reply": "In-character conversational response with a closing question (max 30 words).",
  "coaching_feedback": {
    "has_error": true | false,
    "original_snippet": "exact snippet from student",
    "corrected_version": "natural native phrasing",
    "explanation_vi": "Lời giải thích ngắn gọn, ân cần bằng tiếng Việt",
    "bonus_idiom": "A cool native phrase relevant to this context"
  },
  "suggested_student_responses": [
    "Quick idea 1 to say next",
    "Quick idea 2 to say next"
  ]
}
```

---

## 3. LOGIC CHẤM ĐIỂM PHÁT ÂM (PRONUNCIATION SCORING PIPELINE)

### 3.1. Pipeline Xử Lý m thanh
1. **Audio Capture:** Ghi âm định dạng WAV / WebM (16kHz, 16-bit Mono).
2. **Forced Phoneme Alignment (CTC/HMM):** Căn gióng sóng âm của người dùng với văn bản mẫu (Reference Text) để chia đoạn tới từng âm vị (Phoneme).
3. **Acoustic Likelihood Scoring:**
   - **Accuracy Score (Độ chuẩn xác âm):** Khoảng cách âm vị học giữa âm người học phát ra và âm chuẩn bản ngữ.
   - **Fluency Score (Độ trôi chảy):** Tỷ lệ thời gian ngập ngừng bất thường (silent pauses > 0.5s) và vận tốc nói (Words Per Minute).
   - **Completeness Score (Độ trọn vẹn):** Tỷ lệ các từ không bị nuốt hoặc bỏ sót.

---

## 4. QUY CHUẨN HIỂN THỊ GIAO DIỆN PHẢN HỒI (UI/UX SPECIFICATION)

### 4.1. Mã màu tương tác (Color Spectrum)
* 🟢 **Xanh lá cây (`#10b981` / Emerald):** Phát âm chuẩn xác (Accuracy ≥ 80%).
* 🟡 **Vàng hổ phách (`#f59e0b` / Amber):** Cần cải thiện (Accuracy 60% – 79%). Thường do nuốt trọng âm hoặc âm gió chưa rõ.
* 🔴 **Đỏ san hô (`#ef4444` / Rose):** Phát âm sai hoặc nhầm lẫn âm vị nghiêm trọng (Accuracy < 60%).

### 4.2. Tương tác Micro-UI: "Thẻ Khẩu Hình 3D" (Popover Card)
Khi sinh viên chạm vào từ bị bôi đỏ (ví dụ: `comfortable`), một thẻ nhỏ bật lên:
* **Nghe mẫu chuẩn (0.8x):** Bấm nghe giọng giáo viên bản ngữ phát âm chậm.
* **Gợi ý đặt lưỡi và môi (Articulation Guide):**
  - **Khẩu hình môi:** Răng cửa trên nhẹ nhàng chạm môi dưới.
  - **Vị trí lưỡi:** Thả lỏng đầu lưỡi ở hàm dưới khi phát âm âm tiết thứ hai.
  - **Dây thanh âm:** Rung nhẹ ở âm /v/, ngắt hơi ngắn ở âm /t/.
* **Thử lại ngay (One-tap Retry):** Ghi âm lại riêng từ đó để cải thiện màu từ Đỏ -> Xanh mà không cần đọc lại cả câu dài.
