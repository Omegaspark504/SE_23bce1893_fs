function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function buildVocabulary(texts, maxSize = 200) {
  const freq = new Map();
  for (const text of texts) {
    for (const token of new Set(tokenize(text))) {
      freq.set(token, (freq.get(token) || 0) + 1);
    }
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxSize)
    .map(([token]) => token);
}

function vectorize(text, vocabulary) {
  const counts = new Map();
  for (const token of tokenize(text)) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }
  return vocabulary.map((word) => counts.get(word) || 0);
}

module.exports = { tokenize, buildVocabulary, vectorize };
