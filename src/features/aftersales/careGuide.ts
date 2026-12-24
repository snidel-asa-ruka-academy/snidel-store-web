export interface CareGuide {
  materialLabel: string;
  steps: string[];
}

interface CareRule {
  test: (raw: string, plain: string) => boolean;
  guide: CareGuide;
}

/** Lowercase + strip Vietnamese diacritics for tolerant keyword matching. */
function toPlain(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

const RULES: CareRule[] = [
  {
    test: (_raw, plain) => /tweed/.test(plain),
    guide: {
      materialLabel: "Tweed",
      steps: [
        "Giặt khô chuyên nghiệp, không giặt máy và không vắt.",
        "Phủi nhẹ bụi bằng bàn chải lông mềm theo chiều dệt.",
        "Hấp hơi nhẹ ở khoảng cách 15 cm, tránh đè phẳng trực tiếp.",
        "Treo trên móc có đệm vai, để nơi thoáng mát.",
      ],
    },
  },
  {
    test: (_raw, plain) => /lua|satin/.test(plain),
    guide: {
      materialLabel: "Lụa / Satin",
      steps: [
        "Giặt tay nước lạnh dưới 30°C với nước giặt dịu nhẹ.",
        "Không ngâm lâu, không vắt xoắn; cuộn khăn thấm nước rồi treo lên.",
        "Ủi ở nhiệt độ thấp nhất, mặt trái, có khăn lót.",
        "Tránh nắng gắt và nước hoa trực tiếp lên vải.",
      ],
    },
  },
  {
    test: (_raw, plain) => /len|wool|cardigan|teddy|knit|dan len/.test(plain),
    guide: {
      materialLabel: "Len / Dệt kim",
      steps: [
        "Giặt tay hoặc giặt máy chế độ len với nước lạnh dưới 30°C, túi giặt lưới.",
        "Không vắt, không sấy nhiệt; ép nước nhẹ rồi phơi ngang trên khăn khô.",
        "Gấp gọn thay vì treo móc để tránh giãn vai.",
        "Dùng lược lấy xù nhẹ sau vài lần mặc.",
      ],
    },
  },
  {
    // "dạ" carries its diacritic so it never collides with "da" (leather).
    test: (raw, plain) => /dạ/.test(raw) || /coat|trench|mang to/.test(plain),
    guide: {
      materialLabel: "Dạ / Coat",
      steps: [
        "Giặt khô chuyên nghiệp, không giặt máy.",
        "Làm sạch bụi bằng bàn chải lông mềm, hấp hơi khi cần.",
        "Treo trên móc vai rộng, không nhồi tủ.",
        "Bảo quản trong túi vải thoáng khí khi cất giữ.",
      ],
    },
  },
  {
    test: (_raw, plain) => /ren|lace/.test(plain),
    guide: {
      materialLabel: "Ren / Lace",
      steps: [
        "Giặt tay nhẹ nhàng nước lạnh, dùng nước giặt dịu nhẹ.",
        "Không vắt xoắn; cuộn khăn thấm nước rồi phơi râm mát.",
        "Ủi mặt trái với khăn lót ở nhiệt độ thấp.",
        "Tránh móc vào trang sức, khóa kéo khi mặc.",
      ],
    },
  },
  {
    test: (_raw, plain) => /\bda\b|suede|boots|giay|bag|tui|vi /.test(`${plain} `),
    guide: {
      materialLabel: "Da / Suede",
      steps: [
        "Lau bằng khăn ẩm, không ngâm nước và không giặt máy.",
        "Dùng kem dưỡng da định kỳ, để khô tự nhiên tránh nắng.",
        "Suede dùng bàn chải lông để làm sạch và hồi phục bề mặt.",
        "Bảo quản trong túi vải, nhồi giấy để giữ phom.",
      ],
    },
  },
];

const DEFAULT_GUIDE: CareGuide = {
  materialLabel: "Cotton / Tổng hợp",
  steps: [
    "Giặt máy chế độ nhẹ nước lạnh dưới 30°C, lộn mặt trái.",
    "Không dùng chất tẩy mạnh, phơi râm mát để giữ màu.",
    "Ủi nhiệt độ trung bình, mặt trái khi cần.",
  ],
};

/**
 * Deterministic care guide by product name keywords.
 * Order matters: tweed → lụa/satin → len → dạ/coat → ren → da → default.
 */
export function getCareGuide(productName: string): CareGuide {
  const raw = productName.toLowerCase();
  const plain = toPlain(productName);
  const rule = RULES.find((r) => r.test(raw, plain));
  return rule ? rule.guide : DEFAULT_GUIDE;
}
