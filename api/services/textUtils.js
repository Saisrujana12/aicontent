export const MAX_CONTENT_WORDS = 5000;

const NOISE_PATTERNS = [
  /\b\d+\s*permalink\b/gi,
  /\bpermalink\b/gi,
  /\b(?:read more|learn more|skip to content|copy link|open in app)\b/gi,
  /\b(?:cookie policy|privacy policy|terms of service)\b/gi,
  /@[a-z0-9_]+/gi,
  /https?:\/\/\S+/gi,
];

export function countWords(text = "") {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}

export function trimToWordLimit(text = "", limit = MAX_CONTENT_WORDS) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);

  if (words.length <= limit) {
    return {
      text: words.join(" "),
      originalWords: words.length,
      processedWords: words.length,
      wasTrimmed: false,
    };
  }

  const trimmedWords = words.slice(0, limit);

  return {
    text: trimmedWords.join(" "),
    originalWords: words.length,
    processedWords: trimmedWords.length,
    wasTrimmed: true,
  };
}

export function cleanContent(text = "") {
  const original = String(text ?? "");

  const cleaned = NOISE_PATTERNS.reduce(
    (result, pattern) => result.replace(pattern, " "),
    original
  )
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s*([,.;!?])\s*/g, "$1 ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    text: cleaned,
    wasCleaned: cleaned !== original.trim(),
  };
}

export function prepareContent(text = "", limit = MAX_CONTENT_WORDS) {
  const originalWords = countWords(text);
  const cleaned = cleanContent(text);
  const limited = trimToWordLimit(cleaned.text, limit);

  return {
    text: limited.text,
    originalWords,
    processedWords: limited.processedWords,
    maxWords: limit,
    wasCleaned: cleaned.wasCleaned,
    wasTrimmed: limited.wasTrimmed,
  };
}
