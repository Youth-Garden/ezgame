export interface VocabQuestion {
  id: string;
  word: string;
  partOfSpeech: string;
  prompt: string; // Vietnamese meaning or English definition
  options: string[]; // 4 options
  correctIndex: number;
}

export const VOCAB_QUESTION_BANK: VocabQuestion[] = [
  {
    id: "q1",
    word: "Resilient",
    partOfSpeech: "adj",
    prompt: "Able to withstand or recover quickly from difficult conditions",
    options: ["Kiên cường / Phục hồi nhanh", "Dễ vỡ", "Lười biếng", "Nhút nhát"],
    correctIndex: 0,
  },
  {
    id: "q2",
    word: "Pivotal",
    partOfSpeech: "adj",
    prompt: "Of crucial importance in relation to the development or success of something",
    options: ["Thứ yếu", "Then chốt / Trọng yếu", "Tạm thời", "Ngẫu nhiên"],
    correctIndex: 1,
  },
  {
    id: "q3",
    word: "Ambiguous",
    partOfSpeech: "adj",
    prompt: "Open to more than one interpretation; having a double meaning",
    options: ["Rõ ràng", "Mơ hồ / Nước đôi", "Chính xác", "Tuyệt đối"],
    correctIndex: 1,
  },
  {
    id: "q4",
    word: "Scrutinize",
    partOfSpeech: "verb",
    prompt: "Examine or inspect closely and thoroughly",
    options: ["Bỏ qua", "Nhìn lướt", "Xem xét kỹ lưỡng", "Sao chép"],
    correctIndex: 2,
  },
  {
    id: "q5",
    word: "Eloquent",
    partOfSpeech: "adj",
    prompt: "Fluent or persuasive in speaking or writing",
    options: ["Hùng biện / Hoạt ngôn", "Ngập ngừng", "Nhạt nhẽo", "Khó hiểu"],
    correctIndex: 0,
  },
  {
    id: "q6",
    word: "Pragmatic",
    partOfSpeech: "adj",
    prompt: "Dealing with things sensibly and realistically based on practical considerations",
    options: ["Thực tế / Thực dụng", "Mộng mơ", "Lý thuyết suông", "Liều lĩnh"],
    correctIndex: 0,
  },
  {
    id: "q7",
    word: "Mitigate",
    partOfSpeech: "verb",
    prompt: "Make less severe, serious, or painful",
    options: ["Làm trầm trọng thêm", "Giảm nhẹ / Làm dịu", "Mở rộng", "Chấm dứt"],
    correctIndex: 1,
  },
  {
    id: "q8",
    word: "Authentic",
    partOfSpeech: "adj",
    prompt: "Of undisputed origin; genuine",
    options: ["Giả mạo", "Sao chép", "Đích thực / Nguyên bản", "Tạm bợ"],
    correctIndex: 2,
  },
];
