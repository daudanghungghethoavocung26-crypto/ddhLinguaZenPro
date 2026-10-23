# TÀI LIỆU ĐẶC TẢ TÍNH NĂNG (PRODUCT REQUIREMENTS DOCUMENT - PRD)
## HỆ THỐNG GAMIFICATION: STREAK & LEADERBOARD DÀNH CHO HỌC SINH / SINH VIÊN
**Tác giả:** Gamification Lead & Senior EdTech Product Manager  
**Dự án:** Nền tảng Học Ngoại Ngữ Chuyên Sâu (LinguaZen)  
**Phiên bản:** 1.0 - Production Ready  
**Đối tượng mục tiêu:** Học sinh THPT & Sinh viên Đại học (Gen Z)

---

## 1. MỤC TIÊU & ĐỘNG LỰC SẢN PHẨM (OBJECTIVES & PSYCHOLOGY)

### 1.1. Thách thức cốt lõi của Học sinh / Sinh viên
* **Sự trì hoãn (Procrastination):** Thường học dồn trước kỳ thi và bỏ bẵng sau kỳ thi, làm mất phản xạ ngôn ngữ.
* **Lịch trình biến động:** Tuần bình thường rảnh, nhưng khi vào tuần thi đại cương / đồ án / chạy deadline thì không có quá 15 phút mỗi ngày.
* **Tâm lý sợ thua kém (FOMO) & Nhu cầu thể hiện bản thân:** Muốn được ghi nhận thành tích với bạn bè đồng lứa nhưng ghét cảm giác bị ép buộc hay áp lực độc hại (Toxic pressure).

### 1.2. Mục tiêu đo lường (Product KPIs)
* **D7 / D30 Retention Rate:** Tăng tỷ lệ duy trì người dùng quay lại sau 7 và 30 ngày lên tối thiểu **+35%**.
* **Daily Active Users (DAU) / Monthly Active Users (MAU):** Đạt tỷ lệ gắn kết Stickiness > **0.42**.
* **Hoàn thành tối thiểu (Micro-commitment):** Giảm tỷ lệ rơi rụng (churn) vào mùa thi cử thông qua cơ chế *Streak Freeze* & *Mini-tasks*.

---

## 2. LOGIC CHI TIẾT: HỆ THỐNG CHUỖI NGÀY HỌC (STREAK ENGINE)

### 2.1. Định nghĩa điều kiện hoàn thành 1 ngày học (Daily Completion Criteria)
Để tránh hiện tượng người học "vào app bấm lướt 10 giây để giữ chuỗi" mà không thực sự học, nhưng đồng thời không đặt ra rào cản quá cao gây nản lòng, hệ thống áp dụng cơ chế **Micro-threshold (Ngưỡng Cam Kết Tối Thiểu)**:

* **Điều kiện cần (Đạt 1 trong 3 tiêu chí sau trong ngày từ 00:00:00 đến 23:59:59 theo múi giờ địa phương):**
  1. **Tiêu chí XP:** Tích lũy tối thiểu **20 XP** trong ngày (Tương đương 1 bài học ngắn hoặc ôn 10 flashcards).
  2. **Tiêu chí Thời gian học tập thực:** Đạt tối thiểu **5 phút** học tập tập trung (Active study time tính bằng Pomodoro hoặc tương tác bài giảng, không tính thời gian treo app).
  3. **Tiêu chí Nhiệm vụ:** Hoàn thành trọn vẹn **1 Tình huống thực tế (Scenario)** hoặc **10 thẻ từ vựng ngắt quãng (SM-2 SRS Reviews)**.

* **Trạng thái chuỗi (Streak States):**
  * `NOT_STARTED` (0 XP hôm nay): Ngọn lửa màu xám tro, có chỉ số đếm ngược thời gian còn lại trong ngày.
  * `IN_PROGRESS` (1 - 19 XP): Ngọn lửa bập bùng tia sáng nhỏ, kèm thanh tiến độ tròn `xpToday / 20`.
  * `COMPLETED` (>= 20 XP): Ngọn lửa rực cháy hiệu ứng Cam - Vàng Gold kèm âm thanh chimes vui nhộn, +1 vào bộ đếm Streak.
  * `FROZEN` (Được bảo vệ bởi Streak Freeze): Ngọn lửa chuyển sang màu Xanh Băng ánh tuyết, chuỗi không tăng nhưng không bị reset về 0.
  * `BROKEN` (Lỡ ngày và không có Freeze): Reset về 0, kích hoạt cơ chế Cứu Chuỗi (Streak Repair) trong 48h.

### 2.2. Tính năng "Đóng Băng Chuỗi" (Streak Freeze) & Cơ chế Cứu Nguy Mùa Thi
* **Logic hoạt động:**
  * **Trang bị sẵn (Equip-before):** Học sinh dùng tiền ảo tích lũy trong app (**Gems**) mua "Túi Băng Bảo Vệ" trong Cửa Hàng (Zen Shop).
  * **Giá quy đổi:** **50 Gems / 1 Freeze**. Người dùng kiếm được Gems bằng cách học liên tục (mỗi ngày hoàn thành tặng 10 Gems, vượt mốc 7 ngày tặng 50 Gems).
  * **Giới hạn lưu trữ:** Tối đa **2 Freeze** trong túi đồ cùng lúc (chống tình trạng ỷ lại mua gom để nghỉ học cả tháng).
  * **Cơ chế Tự Động Kích Hoạt (Auto-trigger):** Đúng **23:59:59**, nếu người dùng chưa đạt 20 XP và tài khoản có trang bị Freeze, hệ thống tự động tiêu thụ 1 Freeze, chuyển trạng thái ngày thành `FROZEN` và gửi thông báo chúc ngủ ngon.
* **Chế độ Đặc Quyền "Exam Shield" (Khiên Mùa Thi):**
  * Sinh viên có thể bật chế độ "Tuần Ôn Thi" trước 3 ngày. Giảm ngưỡng hoàn thành ngày xuống chỉ còn **1 câu phản xạ (5 XP / 1 phút)** hoặc cho phép ghép cặp bạn cùng tiến (Study Buddy) học gánh chuỗi cho nhau.
* **Cơ chế Chuộc Chuỗi (Streak Repair - 48h Grace Period):**
  * Nếu lỡ bị đứt chuỗi do sự cố bất khả kháng, trong vòng 48 giờ sau khi đứt, người dùng có thể thực hiện **"Thử thách Cứu Chuỗi"**: Làm 1 bài test phản xạ 15 câu đạt trên 80% điểm + trả 80 Gems để hồi sinh chuỗi ngọn lửa.

---

## 3. LOGIC CHI TIẾT: HỆ THỐNG BẢNG XẾP HẠNG TUẦN (WEEKLY LEADERBOARD)

### 3.1. Cơ chế Gom Cụm 30 Người (Cohort-based Matchmaking)
* **Quy mô:** Mỗi phòng đấu giải (League Room) gồm đúng **30 người chơi ngẫu nhiên**.
* **Nguyên tắc ghép phòng công bằng (Fair Play Clustering):**
  * **Không ghép người mới với "học bá cày cuốc":** Gom dựa theo nhóm trình độ (CEFR A1, A2, B1, B2, C1) và mức độ hoạt động trung bình (Average XP/day).
  * **Rolling Start (Kích hoạt linh hoạt):** Phòng đấu không tự tạo vào 00:00 Thứ Hai mà chỉ chính thức gán người học vào phòng 30 người **ngay sau khi họ hoàn thành bài học đầu tiên trong tuần mới**. Người bận rộn thứ Tư mới vào học sẽ được ghép với nhóm cùng vào học muộn, không bị người khác bỏ xa từ thứ Hai.
* **Chu kỳ giải đấu:**
  * **Bắt đầu:** 00:00 Thứ Hai.
  * **Kết thúc:** 23:59 Chủ Nhật (theo múi giờ của người dùng).
  * Đúng 00:00 Thứ Hai: Kết sổ, phát thưởng, hiển thị bảng vinh danh và chuyển hạng.

### 3.2. Hệ thống Tên 7 Giải Đấu Mang Phong Cách Trẻ Trung, Gen Z
Lấy cảm hứng từ sự thăng tiến sức mạnh của game thủ, ngôn từ gần gũi, tôn vinh tinh thần "học bá":

| Cấp Bậc | Tên Giải Đấu (VN) | Tên Quốc Tế (Slug) | Icon | Mô Tả Phong Cách |
| :--- | :--- | :--- | :---: | :--- |
| **Cấp 1** | **Tập Sự Khởi Đầu** | Bronze Rookie | 🥉 | *"Chập chững gieo mầm - Hành trình vạn dặm bắt đầu từ 5 từ vựng"* |
| **Cấp 2** | **Chiến Binh Bứt Tốc** | Silver Striker | 🥈 | *"Phá kén thành bướm - Tốc độ học tập tăng vọt"* |
| **Cấp 3** | **Bậc Thầy Bản Lĩnh** | Gold Vanguard | 🥇 | *"Lên tay thấy rõ - Tự tin bắn phản xạ không cần phụ đề"* |
| **Cấp 4** | **Tinh Anh Đột Phá** | Platinum Elite | 💠 | *"Học bá xuất hiện - Ngữ pháp chuẩn chỉnh, từ vựng sắc bén"* |
| **Cấp 5** | **Kim Cương Bất Bại** | Diamond Titan | 💎 | *"Tỏa sáng rực rỡ - Đỉnh cao kiên trì, không sợ kỳ thi"* |
| **Cấp 6** | **Đại Sư Vô Cực** | Master Mind | 👑 | *"Chúa tể ngôn ngữ - Phản xạ như tiếng mẹ đẻ"* |
| **Cấp 7** | **Huyền Thoại Bất Tử** | Immortal Legend | ⚔️ | *"Vua Lì Đòn - Đỉnh cao danh vọng của mọi sinh viên"* |

### 3.3. Quy chế Phân Tầng: Thăng Hạng & Xuống Hạng trong Phòng 30 Người

```
[HẠNG 1 - 3]   🏆 PODIUM VINH DANH (Nhận Rương Thần Kỳ + 150/100/75 Gems + Thăng Hạng)
--------------------------------------------------------------------------------------
[HẠNG 4 - 10]  🟢 VÙNG THĂNG HẠNG (Promotion Zone) -> Nhảy vọt lên Giải cao hơn tuần tới
--------------------------------------------------------------------------------------
[HẠNG 11 - 25] 🟡 VÙNG AN TOÀN (Safe Zone) -> Giữ nguyên hạng giải đấu
--------------------------------------------------------------------------------------
[HẠNG 26 - 30] 🔴 VÙNG XUỐNG HẠNG (Demotion Zone) -> Rớt xuống Giải thấp hơn nếu không bứt phá
```

* **Quy định rớt hạng:**
  * Giải Tập Sự (Cấp 1) không có cơ chế rớt hạng (bảo vệ người mới).
  * Đối với các giải từ Chiến Binh trở lên: 5 người đứng cuối bảng (Bottom 5: hạng 26 đến 30) sẽ bị hạ 1 bậc giải vào tuần kế tiếp.
  * Có hiển thị **Đường Nguy Hiểm Màu Đỏ (Danger Cutoff Line)** và cảnh báo kèm đồng hồ đếm ngược trước khi giải đấu đóng lại.

---

## 4. UX/UI & 3 MẪU THÔNG BÁO ĐẨY (PUSH NOTIFICATIONS - GEN Z TONE)

### 4.1. Nguyên tắc viết thông báo cho Học sinh / Sinh viên
* **Không "Guilt-tripping" (Không làm người dùng cảm thấy tội lỗi):** Tránh thông báo toxic kiểu "Bạn đã làm thất vọng gia sư AI".
* **Gần gũi, bắt trend tự nhiên:** Sử dụng ngôn từ hóm hỉnh, liên hệ thực tế mùa thi, thói quen lướt TikTok/deadline của sinh viên.
* **Kêu gọi hành động cực ngắn (Actionable CTA):** Luôn nêu rõ thời gian cần thiết (chỉ 2 - 3 phút) để giảm sự ngần ngại mở app.

### 4.2. Chi tiết 3 Mẫu Thông Báo Đẩy

#### Mẫu 1: Nhắc nhở buổi tối (20:00 - T-4 Tiếng trước khi hết ngày)
* **Mục tiêu:** Nhắc nhẹ nhàng khi sinh viên vừa ăn tối hoặc chuẩn bị ngồi vào bàn học.
* **Tiêu đề:** `🔥 Ngọn lửa 12 ngày đang réo gọi bạn!`
* **Nội dung:** *"Học ngoại ngữ không cam kết bạn có người yêu, nhưng để tắt mất chuỗi Streak cả tuần thì cay đỏ mắt thật đấy! 😭 Vào lướt nhanh 5 câu phản xạ 3 phút rồi ra xem TikTok tiếp nha bro!"*
* **Nút hành động:** `Học 3 phút giữ chuỗi`

#### Mẫu 2: Hỗ trợ mùa thi / Giải cứu áp lực (22:30 - T-90 Phút trước khi hết ngày)
* **Mục tiêu:** Thấu hiểu những ngày sinh viên bận làm tiểu luận / ôn thi học kỳ, kích hoạt giải pháp an toàn.
* **Tiêu đề:** `🧊 Deadlines dí sấp mặt đúng không? ZenFreeze bảo kê!`
* **Nội dung:** *"Đang bận cày đồ án hay ôn thi đại cương hả học bá? Yên tâm, Túi Băng ZenFreeze đã tự động đóng băng hộ chuỗi hôm nay! Lo thi cho tốt nhé, mai rảnh học bù sau! 🛡️✨"*
* **Nút hành động:** `Xem trạng thái chuỗi`

#### Mẫu 3: Báo động khẩn cấp phút bù giờ (23:45 - T-15 Phút trước nửa đêm)
* **Mục tiêu:** Thúc giục bứt phá phút chót, kích hoạt bản năng cứu ngọn lửa mà không gây khó chịu.
* **Tiêu đề:** `⚡ Phút bù giờ 89 rồi người anh em ơi!`
* **Nội dung:** *"15 phút nữa ngọn lửa bay màu vĩnh viễn! 🏃‍♂️💨 Đúng 1 bài từ vựng 90 giây để cứu chuỗi và giật lại vị trí Top 10 Bảng Vàng. Lên xe ngay kẻo trễ!"*
* **Nút hành động:** `Cứu chuỗi ngay (1 phút)`

---

## 5. FLOW TRẢI NGHIỆM NGƯỜI DÙNG (UX FLOWS)

```
[User mở App]
      │
      ▼
[Kiểm tra Streak hôm nay]
      ├──> [Đã đạt >= 20 XP] ──> Icon Ngọn Lửa Vàng rực rỡ + Badge "+1 Ngày"
      │
      └──> [Chưa đạt (< 20 XP)]
                │
                ├──> Làm 1 bài học 5 phút hoặc 10 thẻ SRS
                │         │
                │         ▼
                │    [Đạt 20 XP] ──> Bắn Confetti 🎉 + Hiệu ứng Flame Level Up
                │
                └──> Bận không học đến 23:59:59
                          │
                          ├──> [Có Streak Freeze] ──> Kích hoạt Băng Tuyết 🧊 (Chuỗi an toàn)
                          │
                          └──> [Không có Freeze] ──> Chuỗi về 0 ──> Hiện Pop-up "Hồi sinh chuỗi trong 48h"
```

```
[Vào Tab Bảng Xếp Hạng (Leaderboard)]
      │
      ▼
[Hiển thị Phòng 30 người theo League hiện tại]
      ├──> Top 1 - 3: Bục Podium nổi bật màu Vàng / Bạc / Đồng
      ├──> Vị trí của User: Luôn có thanh ghim cố định ở đáy màn hình (Sticky Bottom Bar)
      ├──> Vạch Xanh Thăng Hạng (Hạng 10): "Còn cách Top thăng hạng 45 XP"
      └──> Vạch Đỏ Rớt Hạng (Hạng 25): Cảnh báo nếu User nằm trong Top 26-30
```

---

## 6. THIẾT KẾ WIREFRAME GỢI Ý BẰNG VĂN BẢN (TEXT & ASCII WIREFRAME)

### 6.1. Màn hình Tab Leaderboard & Streak Status (Mobile View - 390x844px)

```text
+-------------------------------------------------------------+
|  [<=] BẢNG XẾP HẠNG TUẦN                 [💎 240]  [🧊 2/2] |
+-------------------------------------------------------------+
|  +-------------------------------------------------------+  |
|  | 🥇 GIẢI ĐẤU: BẬC THẦY BẢN LĨNH (VÀNG)     [TOP 30]   |  |
|  | ⏰ Kết thúc sau: 2 ngày 14 giờ 20 phút               |  |
|  +-------------------------------------------------------+  |
|                                                             |
|                    🏆 TOP 3 TUẦN NÀY 🏆                     |
|                                                             |
|           [🥈 #2]            [👑 #1]            [🥉 #3]     |
|          Minh Anh           Hoàng Nam           Bảo Trâm    |
|          840 XP              1,120 XP            790 XP     |
|         [Bạc + Thăng]      [Vàng + Thăng]      [Đồng + Thăng]|
|                                                             |
|  ---------------------------------------------------------  |
|  🟢 VÙNG THĂNG HẠNG LÊN BẠCH KIM (TOP 4 - 10)               |
|  ---------------------------------------------------------  |
|  #4   [Avatar]  Đức Huy               Streak: 18 🔥  720 XP |
|  #5   [Avatar]  Khánh Linh            Streak: 9  🔥  680 XP |
|  ...                                                        |
|  #8*  [Avatar]  BẠN (Hùng Đậu)        Streak: 14 🔥  550 XP |
|  #9   [Avatar]  Tuấn Kiệt             Streak: 21 🔥  510 XP |
|  #10  [Avatar]  Hồng Nhung            Streak: 5  🔥  480 XP |
|  =========================================================  |
|  🟡 VÙNG TRỤ HẠNG AN TOÀN (HẠNG 11 - 25)                    |
|  =========================================================  |
|  #11  [Avatar]  Quang Hải             Streak: 3  🔥  460 XP |
|  ...                                                        |
|  ---------------------------------------------------------  |
|  🔴 VÙNG NGUY HIỂM XUỐNG HẠNG (BOTTOM 5: HẠNG 26 - 30)      |
|  ---------------------------------------------------------  |
|  #26  [Avatar]  Thanh Tùng            Streak: 1  🔥  110 XP |
|  #27  [Avatar]  Văn Hậu               Streak: 0  🧊   90 XP |
|  ...                                                        |
|  #30  [Avatar]  Gia Huy               Streak: 0  ⚪   20 XP |
|                                                             |
|  +-------------------------------------------------------+  |
|  | [STICKY USER BAR]                                     |  |
|  | #8  [Bạn] Hùng Đậu | Hạng 8/30 🟢 | 550 XP | +30 XP nữa| |
|  | [ Nút: Học Bài Để Leo Top (+20 XP) ]                  |  |
|  +-------------------------------------------------------+  |
|  [Trang chủ]   [SRS Từ vựng]   [Bảng Xếp Hạng]   [Cá nhân]  |
+-------------------------------------------------------------+
```

### 6.2. Màn hình Modal: Đóng Băng Chuỗi (Streak Freeze Shop)

```text
+-------------------------------------------------------------+
|                      [X Đóng lại]                           |
|                                                             |
|                          🧊                                 |
|             TÚI ĐÓNG BĂNG CHUỖI NGÀY                       |
|                 (Zen Streak Freeze)                         |
|                                                             |
|   "Cứu tinh mùa thi cử bận rộn! Tự động bảo vệ chuỗi ngày   |
|    học của bạn nếu hôm nay lỡ quên hoặc phải ôn thi."       |
|                                                             |
|   +-----------------------------------------------------+   |
|   |  Số Đá Quý Hiện Có:               💎 240 Gems       |   |
|   +-----------------------------------------------------+   |
|   |  Trạng thái trang bị:             🧊 1 / 2 Đang có  |   |
|   +-----------------------------------------------------+   |
|                                                             |
|   [ Gói 1 Ngày Đóng Băng: 50 Gems ]                         |
|   (Bảo vệ tự động kích hoạt lúc 23:59 nếu chưa đủ 20 XP)    |
|                                                             |
|   +-----------------------------------------------------+   |
|   |         [ MUA THÊM NGAY (50 GEMS) ]                 |   |
|   +-----------------------------------------------------+   |
|                                                             |
|   Mẹo: Đạt mốc 7 ngày học liên tiếp để nhận thưởng +50 Gems!|
+-------------------------------------------------------------+
```

---

## 7. CƠ CHẾ CHỐNG GIAN LẬN & TRẢI NGHIỆM ĐỀ CAO HỌC THẬT (ANTI-SPAM & WELL-BEING)
1. **XP Cap per Lesson:** Giới hạn tối đa không quá 60 XP / 1 bài học nhằm ngăn chặn việc dùng auto-click bot.
2. **Speed Run Penalty:** Nếu hoàn thành 1 bài 10 câu dưới 8 giây (không kịp đọc câu hỏi), hệ thống sẽ không cộng XP và gắn cờ cảnh báo.
3. **Chống kiệt sức (Digital Wellness):** Sau khi học liên tục hơn 60 phút trong ngày, app gửi thông báo khuyên học sinh nghỉ ngơi uống nước để duy trì trí nhớ dài hạn thay vì "cày điểm mù quáng".
