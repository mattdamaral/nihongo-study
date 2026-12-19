// Reads Japanese aloud with the device's own text-to-speech voice. No audio files.

export const canSpeak = 'speechSynthesis' in window;

/** The Japanese voices this browser can use. Some browsers fill the list late; see onVoices. */
export const japaneseVoices = () =>
  canSpeak ? speechSynthesis.getVoices().filter((v) => /^ja([-_]|$)/i.test(v.lang)) : [];

// Some browsers only start loading voices when first asked, so ask early.
if (canSpeak) speechSynthesis.getVoices();

export const onVoices = (fn: () => void) => {
  if (canSpeak) speechSynthesis.addEventListener('voiceschanged', fn);
};

const START_TIMEOUT_MS = 5000;
// Chrome can drop an utterance nobody holds on to, and then never reports its end.
let current: SpeechSynthesisUtterance | null = null;

/** Says `text`, cutting off anything still playing. Rejects with a readable message if it can't. */
export function speak(text: string, rate = 1, voice: SpeechSynthesisVoice | undefined = japaneseVoices()[0]): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!canSpeak) {
      reject(new Error('This browser has no text-to-speech. Try Chrome.'));
      return;
    }
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = rate;
    if (voice) u.voice = voice;
    const timer = setTimeout(() => {
      speechSynthesis.cancel();
      reject(new Error('The voice didn’t start. Check that the Japanese voice is installed and your text-to-speech engine is set to Google.'));
    }, START_TIMEOUT_MS);
    u.onstart = () => clearTimeout(timer);
    u.onend = () => {
      clearTimeout(timer);
      resolve();
    };
    u.onerror = (e) => {
      clearTimeout(timer);
      // Cut off by the next word: not a problem.
      if (e.error === 'canceled' || e.error === 'interrupted') resolve();
      else if (e.error === 'language-unavailable' || e.error === 'voice-unavailable') reject(new Error('No Japanese voice is installed on this device.'));
      else if (e.error === 'network') reject(new Error('This voice needs internet. Install the offline Japanese voice to use it without.'));
      else reject(new Error(`The voice failed (${e.error}).`));
    };
    current = u;
    speechSynthesis.speak(current);
  });
}

export function stopSpeaking() {
  if (canSpeak && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
}
