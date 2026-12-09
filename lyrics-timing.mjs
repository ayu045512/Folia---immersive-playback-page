export function findRecentLine(lines, time) {
  let low = 0;
  let high = lines.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (lines[middle].startTime <= time) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

export function timedParts(line) {
  const words = line.words ?? [];
  if (words.map(word => word.text).join('') !== line.fullText) return [];

  const parts = words.flatMap(word => {
    const syllables = word.syllables?.map(syllable => ({
      text: syllable.text + (syllable.endsWithSpace ? ' ' : ''),
      startTime: syllable.startTime,
      endTime: syllable.endTime,
    }));
    return syllables?.map(syllable => syllable.text).join('') === word.text ? syllables : [word];
  });
  const timed = parts.filter(part => part.text.trim());
  return timed.length > 1 && timed.some((part, i) => i > 0 && part.startTime !== timed[0].startTime)
    && timed.every(part => Number.isFinite(part.startTime) && Number.isFinite(part.endTime)) ? parts : [];
}
