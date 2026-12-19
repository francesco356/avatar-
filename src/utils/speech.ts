// Italian Web Speech API synthesis + real-time lip-sync viseme engine

export type MouthViseme = 'closed' | 'mbp' | 'fv' | 'ee' | 'aa' | 'oo';

let activeLipTimer: number | null = null;
let activeEndCallback: (() => void) | null = null;
let activeVisemeCallback: ((v: MouthViseme) => void) | null = null;

export function listItalianVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const all = window.speechSynthesis.getVoices();
  const it = all.filter((v) => v.lang.toLowerCase().startsWith('it'));
  return it.length > 0 ? it : all;
}

function charToViseme(ch: string): MouthViseme {
  const c = ch.toLowerCase();
  if ('aàá'.includes(c)) return 'aa';
  if ('eèéêiìí'.includes(c)) return 'ee';
  if ('oòóôuùú'.includes(c)) return 'oo';
  if ('mbp'.includes(c)) return 'mbp';
  if ('fv'.includes(c)) return 'fv';
  if (' ,.!?;:'.includes(c)) return 'closed';
  return 'ee';
}

function buildVisemeTimeline(text: string): MouthViseme[] {
  const frames: MouthViseme[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const v = charToViseme(ch);
    // Avoid freezing on long punctuation bursts
    if (v === 'closed' && frames[frames.length - 1] === 'closed') {
      continue;
    }
    frames.push(v);
    // Hold vowels slightly longer for natural Italian cadence
    if (v === 'aa' || v === 'oo' || v === 'ee') {
      if ('aeiouàèéìòù'.includes(ch.toLowerCase())) {
        frames.push(v);
      }
    }
  }
  return frames;
}

function clearLipTimer() {
  if (activeLipTimer !== null) {
    window.clearInterval(activeLipTimer);
    activeLipTimer = null;
  }
}

export function speakItalian(
  text: string,
  options?: {
    rate?: number;
    voiceURI?: string;
    muted?: boolean;
    onViseme?: (viseme: MouthViseme) => void;
    onEnd?: () => void;
  }
) {
  stopSpeaking();

  const cleaned = text.trim();
  if (!cleaned) {
    options?.onViseme?.('closed');
    options?.onEnd?.();
    return;
  }

  const rate = Math.max(0.7, Math.min(1.25, options?.rate ?? 0.95));
  const timeline = buildVisemeTimeline(cleaned);
  let frameIndex = 0;
  let finished = false;

  activeVisemeCallback = options?.onViseme ?? null;
  activeEndCallback = options?.onEnd ?? null;

  const stepMs = Math.round(78 / rate);

  const finish = () => {
    if (finished) return;
    finished = true;
    clearLipTimer();
    options?.onViseme?.('closed');
    options?.onEnd?.();
    activeVisemeCallback = null;
    activeEndCallback = null;
  };

  // Start syllable-aligned lip-sync ticker
  if (typeof window !== 'undefined') {
    options?.onViseme?.(timeline[0] ?? 'aa');
    activeLipTimer = window.setInterval(() => {
      if (frameIndex >= timeline.length) {
        // Keep subtle talking cadence if browser TTS is still speaking slightly longer
        if (options?.muted || !('speechSynthesis' in window) || !window.speechSynthesis.speaking) {
          finish();
          return;
        }
        options?.onViseme?.(frameIndex % 2 === 0 ? 'ee' : 'closed');
        frameIndex++;
        return;
      }
      options?.onViseme?.(timeline[frameIndex]);
      frameIndex++;
    }, stepMs);
  }

  // If muted or TTS unavailable, run silent visual lip-sync preview for the sentence duration
  if (
    options?.muted ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    const previewMs = Math.min(4800, Math.max(1200, timeline.length * stepMs));
    window.setTimeout(finish, previewMs);
    return;
  }

  try {
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.lang = 'it-IT';
    utter.rate = rate;
    utter.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    if (options?.voiceURI) {
      const selected = voices.find((v) => v.voiceURI === options.voiceURI);
      if (selected) utter.voice = selected;
    } else {
      const italian = voices.find((v) => v.lang.toLowerCase().startsWith('it'));
      if (italian) utter.voice = italian;
    }

    // Re-align lip-sync cursor accurately on browser word boundaries
    utter.onboundary = (event) => {
      if (typeof event.charIndex === 'number' && cleaned.length > 0) {
        const ratio = Math.min(1, event.charIndex / cleaned.length);
        const mapped = Math.floor(ratio * timeline.length);
        if (Math.abs(mapped - frameIndex) > 3) {
          frameIndex = mapped;
        }
        const wordViseme = charToViseme(cleaned[event.charIndex] ?? 'a');
        options?.onViseme?.(wordViseme);
      }
    };

    utter.onend = () => finish();
    utter.onerror = () => finish();

    window.speechSynthesis.speak(utter);
  } catch {
    finish();
  }
}

export function stopSpeaking() {
  clearLipTimer();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancel errors
    }
  }
  activeVisemeCallback?.('closed');
  activeVisemeCallback = null;
  activeEndCallback = null;
}
