export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopKoreanSpeech(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakKorean(
  text: string,
  onStart?: () => void,
  onEnd?: () => void
): void {
  if (!isSpeechSupported()) return;

  window.speechSynthesis.cancel();

  // Clean underline/blank markers so TTS reads naturally
  const cleaned = text
    .replace(/<[^>]+>/g, '')
    .replace(/\(\s*\)/g, ' 빈칸 ')
    .replace(/[㉠㉡㉢㉣]/g, '')
    .trim();

  if (!cleaned) return;

  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.92;

  const voices = window.speechSynthesis.getVoices();
  const koVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ko'));
  if (koVoice) {
    utterance.voice = koVoice;
  }

  utterance.onstart = () => {
    onStart?.();
  };
  utterance.onend = () => {
    onEnd?.();
  };
  utterance.onerror = () => {
    onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
}
