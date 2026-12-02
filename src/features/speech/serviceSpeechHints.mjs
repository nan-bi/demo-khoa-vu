// Speech-to-service classification hints for dictation display only.
// Does NOT classify revenue rows.
export const SERVICE_SPEECH_PATTERNS = {
  'SIÊU_ÂM': [/siêu\s+âm/i, /siêu\s+am\b/i, /doppler/i, /dóp\s*ple/i, /dóp\s*pơ/i, /elastography/i, /vi\s+mạch/i],
  'XQ_VÚ': [/x[\s-]quang/i, /mammograph/i, /mammogram/i, /nhũ\s+ảnh/i, /xquang/i],
  'CĐHA_CAO_CẤP': [/mri/i, /cộng\s+hưởng\s+từ/i, /ct\s+scan/i, /chụp\s+cắt\s+lớp/i, /pet[\s-]ct/i, /phổ\s+hồng\s+ngoại/i],
  'CAN_THIỆP_TIỂU_PHẪU': [/sinh\s+thiế[ct]/i, /can\s+thiệp/i, /chọc\s+hút/i, /fnac/i, /core\s+biopsy/i, /định\s+vị/i, /cắt\s+lọc/i],
  'KHÁM': [/khám\s+vú/i, /thăm\s+khám/i, /khám\s+lâm\s+sàng/i, /khám\s+định\s+kỳ/i, /khám\s+tổng\s+quát/i],
  'GIẢI_PHẪU_BỆNH_GEN': [/giải\s+phẫu\s+bệnh/i, /mô\s+bệnh\s+học/i, /xét\s+nghiệm\s+di\s+truyền/i, /brca/i, /gene[\s-]xpert/i, /immunohistochem/i, /ihc\b/i, /marker\s+ung\s+thư/i],
  'PHẪU_THUẬT': [/phẫu\s+thuật/i, /mổ\s+vú/i, /cắt\s+bỏ/i, /tạo\s+hình/i, /đặt\s+túi\s+ngực/i, /implant/i, /sentinel\s+node/i, /hạch\s+gác/i]
};

export function detectServiceFromSpeech(text = '') {
  if (typeof text !== 'string' || !text.trim()) return [];
  return Object.entries(SERVICE_SPEECH_PATTERNS)
    .filter(([, patterns]) => patterns.some(p => p.test(text)))
    .map(([code]) => code);
}

export const SERVICE_SPEECH_LABELS = {
  'SIÊU_ÂM': 'Siêu âm vú',
  'XQ_VÚ': 'X-quang vú',
  'CĐHA_CAO_CẤP': 'Chẩn đoán hình ảnh cao cấp (MRI/CT)',
  'CAN_THIỆP_TIỂU_PHẪU': 'Can thiệp / tiểu phẫu',
  'KHÁM': 'Khám vú',
  'GIẢI_PHẪU_BỆNH_GEN': 'Giải phẫu bệnh / di truyền',
  'PHẪU_THUẬT': 'Phẫu thuật vú'
};
