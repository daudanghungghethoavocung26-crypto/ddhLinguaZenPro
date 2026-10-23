"""
ADAPTIVE SPACED REPETITION ENGINE (Đậu Language Core)
Designed by AI Engineer & Learning Scientist
Integrating Customized SM-2/FSRS with Knowledge-State Adaptive Learning
"""

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import List, Dict, Optional, Literal
from enum import Enum
import math

class ReviewRating(Enum):
    HARD = "hard"       # Khó: Quên hoặc mất >10s suy nghĩ, chọn sai
    GOOD = "good"       # Vừa sức: Nhớ đúng sau vài giây suy nghĩ
    EASY = "easy"       # Quá dễ: Phản xạ tức thì < 2 giây

class BloomLevel(Enum):
    RECOGNITION = 1    # Nhận biết (Trắc nghiệm 2-4 phương án)
    UNDERSTANDING = 2  # Thông hiểu (Ghép từ, chọn cụm từ tương đương)
    APPLICATION = 3    # Vận dụng (Điền từ vào chỗ trống - Cloze test)
    PRODUCTION = 4     # Vận dụng cao (Viết lại câu, dịch phản xạ tự do)

@dataclass
class SRSState:
    repetition: int = 0
    interval_hours: float = 0.0
    ease_factor: float = 2.5
    stability: float = 1.0          # Độ bền trí nhớ (Memory stability tính theo ngày)
    last_reviewed: Optional[datetime] = None
    due_date: datetime = field(default_factory=datetime.utcnow)
    consecutive_correct: int = 0
    consecutive_errors: int = 0
    total_lapses: int = 0
    is_remedial_mode: bool = False  # Chế độ cứu trợ kích hoạt
    remedial_step: int = 0

@dataclass
class ConceptNode:
    concept_id: str
    type: Literal["vocabulary", "grammar_structure", "collocation"]
    title: str
    rule_summary_vi: str           # Bản tóm tắt cứu trợ 60s
    common_pitfall_vi: str         # Lỗi sai kinh điển mà sinh viên hay mắc
    prerequisite_ids: List[str] = field(default_factory=list)

class AdaptiveSRSEngine:
    def __init__(
        self,
        min_ease: float = 1.3,
        max_ease: float = 3.0,
        target_retention: float = 0.88, # Mục tiêu 88% xác suất nhớ đúng (Ebbinghaus)
    ):
        self.min_ease = min_ease
        self.max_ease = max_ease
        self.target_retention = target_retention

    def calculate_next_review(
        self,
        current_state: SRSState,
        rating: ReviewRating,
        response_time_sec: float
    ) -> SRSState:
        """
        Thuật toán Spaced Repetition tùy biến cho sinh viên:
        Hỗ trợ cả bước học trong ngày (intra-day) lẫn bước nhảy ngày.
        """
        new_state = SRSState(
            repetition=current_state.repetition,
            interval_hours=current_state.interval_hours,
            ease_factor=current_state.ease_factor,
            stability=current_state.stability,
            total_lapses=current_state.total_lapses,
            consecutive_correct=current_state.consecutive_correct,
            consecutive_errors=current_state.consecutive_errors,
            is_remedial_mode=current_state.is_remedial_mode,
            remedial_step=current_state.remedial_step
        )
        now = datetime.utcnow()
        new_state.last_reviewed = now

        # 1. XỬ LÝ KHI NGƯỜI DÙNG ĐÁNH GIÁ "KHÓ" (HARD)
        if rating == ReviewRating.HARD:
            new_state.consecutive_errors += 1
            new_state.consecutive_correct = 0
            new_state.total_lapses += 1
            
            # Ease factor phạt nặng nếu học sinh liên tục quên
            new_state.ease_factor = max(self.min_ease, new_state.ease_factor - 0.20)
            new_state.repetition = 0
            
            # Lịch xuất hiện:
            # Nếu đang trong ngày -> Xuất hiện lại sau 15-30 phút (ngay trong phiên xe buýt hoặc buổi tối)
            new_state.interval_hours = 0.25 # 15 phút
            new_state.stability = max(0.4, new_state.stability * 0.5)

        # 2. XỬ LÝ KHI NGƯỜI DÙNG ĐÁNH GIÁ "VỪA SỨC" (GOOD)
        elif rating == ReviewRating.GOOD:
            new_state.consecutive_correct += 1
            new_state.consecutive_errors = 0
            
            # Ease Factor giữ nguyên hoặc tinh chỉnh nhẹ
            # Nếu trả lời quá chậm (> 8s) -> EF giảm nhẹ 0.05
            if response_time_sec > 8.0:
                new_state.ease_factor = max(self.min_ease, new_state.ease_factor - 0.05)

            if new_state.repetition == 0:
                # Bước 1: 12 giờ sau (ôn lại vào tối cùng ngày hoặc sáng hôm sau)
                new_state.interval_hours = 12.0
                new_state.repetition = 1
            elif new_state.repetition == 1:
                # Bước 2: 1 ngày (24 giờ)
                new_state.interval_hours = 24.0
                new_state.repetition = 2
            elif new_state.repetition == 2:
                # Bước 3: 3 ngày (72 giờ)
                new_state.interval_hours = 72.0
                new_state.repetition = 3
            else:
                # Bước n: Tăng theo cấp số nhân với Ease Factor
                # Công thức: I_new = I_old * EF * (ln(Target_R) / ln(R_cur))
                current_days = new_state.interval_hours / 24.0
                next_days = current_days * new_state.ease_factor
                new_state.interval_hours = round(next_days * 24.0, 1)
                new_state.repetition += 1

        # 3. XỬ LÝ KHI NGƯỜI DÙNG ĐÁNH GIÁ "QUÁ DỄ" (EASY)
        elif rating == ReviewRating.EASY:
            new_state.consecutive_correct += 1
            new_state.consecutive_errors = 0
            
            # Thưởng Ease Factor vì phản xạ thần tốc
            new_state.ease_factor = min(self.max_ease, new_state.ease_factor + 0.15)
            
            if new_state.repetition == 0:
                # Nhảy cóc thẳng lên 2.5 ngày (60 giờ)
                new_state.interval_hours = 60.0
                new_state.repetition = 2
            else:
                # Bước nhảy lớn: Nhân thêm Easy Bonus (1.35x)
                current_days = max(1.0, new_state.interval_hours / 24.0)
                next_days = current_days * new_state.ease_factor * 1.35
                new_state.interval_hours = round(next_days * 24.0, 1)
                new_state.repetition += 1

        # Cập nhật Due Date
        new_state.due_date = now + timedelta(hours=new_state.interval_hours)
        return new_state

    def check_and_apply_adaptive_remediation(
        self,
        state: SRSState,
        concept: ConceptNode
    ) -> Dict:
        """
        Tính năng Học thích ứng (Adaptive Learning):
        Nếu làm sai liên tiếp >= 3 lần (consecutive_errors >= 3),
        backend kích hoạt Chế Độ Cứu Trợ (Scaffolding Remediation).
        """
        if state.consecutive_errors >= 3 and not state.is_remedial_mode:
            state.is_remedial_mode = True
            state.remedial_step = 1

            return {
                "action": "TRIGGER_REMEDIAL_MODE",
                "reason": f"Học sinh sai {state.consecutive_errors} lần liên tiếp trên khái niệm '{concept.title}'",
                "ui_intervention": {
                    "type": "ONE_MINUTE_MICRO_LESSON",
                    "title": f"💡 60s Gỡ Rối: {concept.title}",
                    "rule": concept.rule_summary_vi,
                    "trap_warning": concept.common_pitfall_vi,
                    "action_required": "Đọc tóm tắt và làm 1 câu nhận diện đơn giản"
                },
                "next_exercise_bloom_level": BloomLevel.RECOGNITION.value, # Hạ xuống nhận biết A/B
                "scaffolding_helpers": {
                    "show_highlight_keywords": True,
                    "eliminate_wrong_option": True # Loại sẵn 1 phương án nhiễu
                }
            }

        elif state.is_remedial_mode:
            # Nếu đang trong chế độ cứu trợ và đã làm đúng 2 câu liên tiếp
            if state.consecutive_correct >= 2:
                state.is_remedial_mode = False
                state.remedial_step = 0
                return {
                    "action": "REMEDIAL_COMPLETED",
                    "message": "Tuyệt vời! Bạn đã vượt qua bẫy ngữ pháp này. Đưa bài tập về mức thông thường.",
                    "next_exercise_bloom_level": BloomLevel.APPLICATION.value
                }
            else:
                return {
                    "action": "CONTINUE_REMEDIAL",
                    "next_exercise_bloom_level": BloomLevel.UNDERSTANDING.value,
                    "scaffolding_helpers": {"show_hint": True}
                }

        return {"action": "STANDARD_FLOW"}

    def assemble_micro_learning_session(
        self,
        due_cards: List[Dict],
        target_minutes: int = 3
    ) -> Dict:
        """
        Mô hình Micro-learning cho sinh viên (Tối ưu 3-5 phút):
        - Tổng dung lượng: 5 - 7 mục (Tránh quá tải nhận thức - Cognitive Load Theory).
        - Cấu trúc 3 nhịp: 
          1. Kích hoạt Dopamine (Warm-up 30s): 1-2 từ đã quen để tạo đà tự tin.
          2. Tiêu điểm (Core Workout 2m): 3-4 từ/cấu trúc đến hạn hoặc đang trong cứu trợ.
          3. Tốc độ (Speed Burst 30-45s): 1 câu vận dụng nhanh chốt bài.
        """
        max_items = 6 if target_minutes <= 3 else 8
        selected_items = due_cards[:max_items]

        return {
            "session_id": f"micro_{int(datetime.utcnow().timestamp())}",
            "estimated_duration_sec": target_minutes * 60,
            "target_items_count": len(selected_items),
            "structure": [
                {"phase": "warm_up", "count": min(2, len(selected_items)), "time_budget_sec": 30},
                {"phase": "core_srs", "count": max(1, len(selected_items) - 3), "time_budget_sec": 120},
                {"phase": "speed_burst", "count": 1, "time_budget_sec": 30}
            ],
            "items": selected_items
        }
