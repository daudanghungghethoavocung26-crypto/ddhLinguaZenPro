# TÀI LIỆU ĐẶC TẢ TRẢI NGHIỆM NGƯỜI DÙNG (UX RESEARCH & COMMUNITY PRD)
## TÍNH NĂNG "HỌC NHÓM TRỰC TUYẾN" (STUDY SQUAD) & "PHÒNG TỰ HỌC ẢO" (VIRTUAL STUDY ROOM)
**Tác giả:** UX Researcher & Senior Community Manager  
**Dự án:** LinguaZen - Nền tảng Học Ngoại Ngữ Chuyên Sâu  
**Đối tượng:** Sinh viên Đại học & Học sinh THPT (Gen Z)

---

## 1. PHÂN TÍCH TÂM LÝ HỌC & NGHIÊN CỨU NGƯỜI DÙNG (UX RESEARCH INSIGHTS)

### 1.1. Thực trạng & Nỗi đau của Sinh viên (Pain Points)
1. **Sự cô đơn trong học tập (Study Isolation):** Việc tự học qua app một mình thường nhàm chán, thiếu sự gắn kết xã hội và dễ bỏ cuộc sau 3-5 ngày.
2. **Kém kỷ luật khi ở một mình:** Dễ bị xao nhãng bởi Facebook, TikTok, game khi ngồi vào bàn học.
3. **Thế lưỡng nan về học nhóm:** Muốn học cùng bạn để có động lực, nhưng các buổi học nhóm trên Zoom/Discord thường biến thành "buổi buôn chuyện, bàn tán chuyện phiếm", phản tác dụng.

### 1.2. Giải pháp Sản phẩm: Two-Pillar Community Model
* **Trụ cột 1: Thử thách nhóm (Study Squad Quest - 2 đến 5 thành viên):** Dùng áp lực đồng trang lứa tích cực (Positive Peer Pressure) và mục tiêu chung để gắn kết trách nhiệm.
* **Trụ cột 2: Phòng tự học ảo (Silent Study With Me):** Tạo không gian hiện diện xã hội (Social Presence) mà không gây ồn ào; đồng hồ Pomodoro đồng bộ, bật avatar/camera nhưng mic luôn tắt để tập trung sâu.

---

## 2. LUỒNG TRẢI NGHIỆM NGƯỜI DÙNG CHI TIẾT (END-TO-END USER FLOWS)

```
[GIAI ĐOẠN 1: ONBOARDING & LẬP ĐỘI]
  User bấm "Tạo Đội Học Tập" hoặc "Nhập Mã Mời" (2 - 5 người)
  └──> Đặt tên đội vui nhộn (VD: "Săn IELTS 7.5+ Bách Khoa")
  └──> Sinh liên kết / Mã mời 6 ký tự (VD: HUST75) gửi qua Messenger / Zalo
  └──> Đội đủ thành viên ──> Hệ thống gán mục tiêu tuần: 1,800 XP cả đội

[GIAI ĐOẠN 2: TRONG TUẦN - CƠ CHẾ ĐỒNG HÀNH & ÁP LỰC TÍCH CỰC]
  Mỗi thành viên làm bài học SRS, Luyện tình huống, Thi thử -> XP tự động cộng dồn
  ├──> Thanh tiến độ chung (Shared Progress Bar) cập nhật Real-time
  ├──> Bảng xếp hạng nội bộ đội: Ai cày nhiều nhất? Ai đang tụt lại phía sau?
  └──> CƠ CHẾ "GÕ ĐẦU NHẮC HỌC" (NUDGE / POKE):
        • Nếu thành viên đạt dưới 100 XP (Báo động lười biếng ⚠️)
        • Đồng đội bấm nút "Gõ đầu": Gửi notification dí dỏm, bắt trend
        • Quy tắc "Một con sâu làm rầu nồi canh": Nếu 1 người < 100 XP vào Chủ Nhật,
          Rương kho báu tuần đó bị giảm 50% phần thưởng!

[GIAI ĐOẠN 3: PHÒNG TỰ HỌC ẢO (VIRTUAL SILENT STUDY ROOM)]
  Học sinh bấm "Vào Bàn Học Chung"
  ├──> Đặt trạng thái mục tiêu: "Đang ôn 20 từ vựng N3", "Luyện đề Cam 18"
  ├──> Đồng hồ Pomodoro 25/5 đồng bộ thời gian với bạn cùng bàn
  ├──> Âm thanh nền: Lofi chill, tiếng mưa rơi, âm hưởng quán cà phê
  ├──> Muted Mic tuyệt đối: Không voice chat, không ồn ào
  └──> Tương tác không lời: Nút thả tim (Silent Kudos ❤️), nâng cốc cà phê (☕)

[GIAI ĐOẠN 4: ĐÓNG TUẦN & MỞ KHÓA RƯƠNG KHO BÁU]
  Đúng 23:59 Chủ Nhật: Hệ thống chốt số liệu
  ├──> Đạt mốc 1,800 XP + Không ai bị phạt:
  │     └──> Bắn pháo hoa Confetti 🎉
  │     └──> Mở Rương: Nhận +120 Gems, Huy hiệu hiếm, Voucher học phí, Ebook PDF
  └──> Không đạt mốc: Giữ lửa động viên, hoàn lại 30% quà an ủi và reset tuần mới
```

---

## 3. CƠ CHẾ THƯỞNG PHẠT & GIỮ NHIỆT CỘNG ĐỒNG

### 3.1. Cơ chế Rương Kho Báu Đa Tầng (Tiered Chests)
* **Rương Đồng (1,000 XP):** 40 Gems + 1 Voucher 10% khóa học.
* **Rương Bạc (1,400 XP):** 80 Gems + 1 Voucher 20% + PDF Tổng hợp ngữ pháp.
* **Rương Vàng Tối Thượng (1,800 XP):** 120 Gems + Huy hiệu "Tri Kỷ Cùng Tiến" + Ebook 120 Collocations C1 + Voucher 30%.

### 3.2. Cơ chế Áp Lực Tích Cực (Positive Accountability)
* **Ngưỡng sàn đóng góp (Min Contribution Threshold):** 100 XP / thành viên / tuần.
* **Thành viên "Gánh team" (MVP of the Week):** Người đóng góp nhiều XP nhất được trao danh hiệu Vương miện "Đội Trưởng Gánh Tạ" và nhận thêm 20% Gems.
* **Cú gõ đầu hối thúc (Fun Nudge):**
  - Mẫu tin nhắn: *"Ê bạn ơi, cả đội đang cách Rương Kho Báu có 80 XP thôi! Nhảy vào lướt 5 thẻ từ vựng gánh team đi nào! 🏃‍♂️💨"*
  - Giới hạn: Mỗi người chỉ được Nudge bạn cùng đội tối đa 2 lần/ngày để tránh spam.

---

## 4. BẢN VẼ WIREFRAME GIAO DIỆN VĂN BẢN (TEXT & ASCII WIREFRAME)

```text
+-------------------------------------------------------------+
|  [Học nhóm & Phòng ảo]         [Mã Đội: HUST75] [💎 240]   |
+-------------------------------------------------------------+
|  [ [Trophy] Đội Học Tập (Squad) ]  [ [Clock] Phòng Học Ảo ] |
|                                                             |
|  +-------------------------------------------------------+  |
|  | 🛡️ BIỆT ĐỘI SĂN IELTS 7.5+ BÁCH KHOA                  |  |
|  | Mục tiêu tuần: 1,800 XP  |  Tiến độ: 1,420 / 1,800 XP |  |
|  | [██████████████████████████████████░░░░░░] 78%        |  |
|  | ⚠️ Lưu ý: Quang Huy mới đạt 70 XP (Cần tối thiểu 100) |  |
|  +-------------------------------------------------------+  |
|                                                             |
|  BẢNG ĐÓNG GÓP THÀNH VIÊN (4/5 BẠN)                         |
|  ---------------------------------------------------------  |
|  👑 #1  Hoàng Nam (Đội trưởng)   520 XP  🔥 19d  [Đã đạt]   |
|  🚀 #2  BẠN (Hùng Đậu)           450 XP  🔥 14d  [Đã đạt]   |
|  👩‍💻 #3  Phương Linh              380 XP  🔥 12d  [Đã đạt]   |
|  😴 #4  Quang Huy (Báo thủ)      70 XP   🔥 1d   [⚠️ CẦN HỌC]|
|         --> [ Nút: 🔔 Gõ Đầu Nhắc Học ]                     |
|                                                             |
|  +-------------------------------------------------------+  |
|  | 🎁 RƯƠNG KHO BÁU BÁCH KHOA (MỞ KHI ĐẠT 1,800 XP)      |  |
|  | • 💎 +120 Gems  • 📜 Ebook 120 Collocations C1        |  |
|  | • 🎟️ Voucher giảm 30% học phí                         |  |
|  | [ Nút: Mở Khóa Rương Kho Báu ]                        |  |
|  +-------------------------------------------------------+  |
+-------------------------------------------------------------+
```

```text
[GIAO DIỆN PHÒNG HỌC ẢO - SILENT STUDY WITH ME]
+-------------------------------------------------------------+
|  🎯 CHU KỲ TẬP TRUNG POMODORO (25 PHÚT)                    |
|                                                             |
|                     24 : 15                                 |
|                                                             |
|          [ ▶ Tạm Dừng ]        [ ↺ Đặt lại ]                |
|                                                             |
|  Âm thanh thư giãn: [🌧️ Mưa rơi]  [☕ Quán Cafe]  [🔇 Tắt]  |
|  Nhiệm vụ của bạn: "Ôn 20 từ vựng SRS & Ngữ pháp đảo ngữ"   |
|  (Mic luôn tắt - Yên tĩnh tuyệt đối)                        |
|                                                             |
|  BẠN CÙNG BÀN ĐANG TRỰC TUYẾN (3 người)                     |
|  +--------------------+ +--------------------+ +----------+ |
|  | 👩‍🎓 Khánh Vy (NEU)  | | 👨‍💻 Minh Đức (HUST) | | 🐱 Trâm  | |
|  | 45 phút tập trung  | | 110 phút tập trung | | 30 phút  | |
|  | [ ✍️ Đang viết bài ]| | [ 📖 Đang đọc Cam ]| | [ 🎧 Lofi] |
|  | 🔇 Muted [❤️ 18]   | | 🔇 Muted [❤️ 32]   | | 🔇 [❤️14]| |
|  +--------------------+ +--------------------+ +----------+ |
+-------------------------------------------------------------+
```
