import * as Speech from 'expo-speech';

export interface SpeakOptions {
  /** BCP-47 voice language, e.g. `de-DE`. */
  language?: string;
  /** Called when this platform cannot start speech; never claimed as offline playback. */
  onUnavailable?: () => void;
}

/**
 * Speak text with an explicit voice language. Returns whether a speech request
 * was accepted so callers can show an honest text-only fallback; platform voice
 * availability and offline playback are not claimed.
 */
export const speakText = (text: string, options: SpeakOptions = {}): boolean => {
  try {
    if (!Speech || typeof Speech.speak !== 'function') {
      options.onUnavailable?.();
      return false;
    }
    Speech.speak(text, options.language ? { language: options.language } : undefined);
    return true;
  } catch (err) {
    console.error('[TTS ERROR]', err);
    options.onUnavailable?.();
    return false;
  }
};

export const stopSpeaking = () => {
  try {
    Speech.stop();
  } catch (err) {
    console.error('[TTS ERROR]', err);
  }
};
