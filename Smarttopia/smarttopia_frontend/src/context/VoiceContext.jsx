import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const VoiceContext = createContext();

const STORAGE_KEY = 'smarttopia_voice_settings';

export const ACCENTS = [
  { code: 'en-US', label: 'American English', flag: '🇺🇸', lang: 'en' },
  { code: 'en-GB', label: 'British English', flag: '🇬🇧', lang: 'en' },
  { code: 'en-IN', label: 'Indian English', flag: '🇮🇳', lang: 'en' },
  { code: 'en-AU', label: 'Australian English', flag: '🇦🇺', lang: 'en' },
  // Multilingual future-ready options:
  { code: 'te-IN', label: 'Telugu (తెలుగు)', flag: '🇮🇳', lang: 'te' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)', flag: '🇮🇳', lang: 'hi' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)', flag: '🇮🇳', lang: 'kn' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', flag: '🇮🇳', lang: 'ta' },
];

export const VOICE_STYLES = [
  { id: 'friendly', name: 'Friendly Tutor', desc: 'Warm, supportive, and encouraging tone', pitch: 1.05, rateMod: 0.95 },
  { id: 'professional', name: 'Professional Teacher', desc: 'Clear, authoritative, and structured', pitch: 1.0, rateMod: 1.0 },
  { id: 'calm', name: 'Calm & Soft', desc: 'Gentle, patient, and measured pace', pitch: 0.95, rateMod: 0.88, volume: 0.85 },
  { id: 'energetic', name: 'Energetic', desc: 'Upbeat, motivating, and dynamic', pitch: 1.15, rateMod: 1.1 },
  { id: 'conversational', name: 'Conversational', desc: 'Natural, casual, and fluid dialogue', pitch: 1.0, rateMod: 1.02 },
];

export const SPEECH_SPEEDS = [
  { value: 0.75, label: '0.75x (Slower)' },
  { value: 1.0, label: '1.0x (Normal)' },
  { value: 1.25, label: '1.25x (Fast)' },
  { value: 1.5, label: '1.5x (Faster)' },
];

export function VoiceProvider({ children }) {
  // ─── Settings State ────────────────────────────────────────────────────────
  const [accent, setAccent] = useState('en-US');
  const [language, setLanguage] = useState('en');
  const [voiceStyle, setVoiceStyle] = useState('friendly');
  const [speed, setSpeed] = useState(1.0);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [continuousConversation, setContinuousConversation] = useState(false);

  // ─── Browser Voices & Capability ───────────────────────────────────────────
  const [availableVoices, setAvailableVoices] = useState([]);
  const [isSynthesisSupported, setIsSynthesisSupported] = useState(false);
  const [isRecognitionSupported, setIsRecognitionSupported] = useState(false);

  // ─── Playback State ────────────────────────────────────────────────────────
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState(null);
  const [speakingText, setSpeakingText] = useState('');

  // ─── Speech Recognition State ──────────────────────────────────────────────
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [recognitionError, setRecognitionError] = useState(null);

  // References
  const recognitionRef = useRef(null);
  const currentUtteranceRef = useRef(null);
  const onSpeechEndCallbackRef = useRef(null);

  // ─── Load Settings from LocalStorage ───────────────────────────────────────
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.accent) setAccent(parsed.accent);
        if (parsed.language) setLanguage(parsed.language);
        if (parsed.voiceStyle) setVoiceStyle(parsed.voiceStyle);
        if (parsed.speed !== undefined) setSpeed(parsed.speed);
        if (parsed.selectedVoiceURI !== undefined) setSelectedVoiceURI(parsed.selectedVoiceURI);
        if (parsed.autoSpeak !== undefined) setAutoSpeak(parsed.autoSpeak);
        if (parsed.continuousConversation !== undefined) setContinuousConversation(parsed.continuousConversation);
      }
    } catch (err) {
      console.warn('Failed to load voice settings:', err);
    }
  }, []);

  // ─── Save Settings ─────────────────────────────────────────────────────────
  const saveSettings = useCallback((newSettings) => {
    try {
      const merged = {
        accent,
        language,
        voiceStyle,
        speed,
        selectedVoiceURI,
        autoSpeak,
        continuousConversation,
        ...newSettings,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch (err) {
      console.warn('Failed to save voice settings:', err);
    }
  }, [accent, language, voiceStyle, speed, selectedVoiceURI, autoSpeak, continuousConversation]);

  // ─── Detect & Populate Browser Voices ──────────────────────────────────────
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setIsSynthesisSupported(true);

      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices() || [];
        setAvailableVoices(voices);

        // Auto-select a matching voice if not already selected
        if (!selectedVoiceURI && voices.length > 0) {
          const match = voices.find((v) => v.lang.replace('_', '-').startsWith(accent)) ||
                        voices.find((v) => v.lang.startsWith(accent.split('-')[0])) ||
                        voices[0];
          if (match) setSelectedVoiceURI(match.voiceURI);
        }
      };

      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    } else {
      setIsSynthesisSupported(false);
    }

    // Check SpeechRecognition support
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      setIsRecognitionSupported(!!SpeechRecognition);
    }
  }, [accent, selectedVoiceURI]);

  // ─── Clean Markdown for Spoken Output ──────────────────────────────────────
  const cleanTextForSpeech = (rawText) => {
    if (!rawText) return '';
    let text = rawText;

    // Replace code blocks with a brief natural phrase
    text = text.replace(/```[\s\S]*?```/g, ' Here is the code example shown on screen. ');

    // Remove inline code ticks
    text = text.replace(/`([^`]+)`/g, '$1');

    // Remove markdown headers
    text = text.replace(/#{1,6}\s+/g, '');

    // Remove markdown bold/italics
    text = text.replace(/(\*\*|__)(.*?)\1/g, '$2');
    text = text.replace(/(\*|_)(.*?)\1/g, '$2');

    // Remove markdown links [text](url) -> text
    text = text.replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1');

    // Remove markdown blockquotes
    text = text.replace(/^>\s+/gm, '');

    // Replace multiple newlines with a natural pause
    text = text.replace(/\n+/g, '. ');

    // Normalize spaces
    text = text.replace(/\s+/g, ' ').trim();

    return text;
  };

  // ─── Speech Synthesis Controls ─────────────────────────────────────────────
  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
      setCurrentlySpeakingId(null);
      setSpeakingText('');
      if (onSpeechEndCallbackRef.current) {
        onSpeechEndCallbackRef.current();
        onSpeechEndCallbackRef.current = null;
      }
    }
  }, []);

  const pauseSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        setIsPaused(true);
      }
    }
  }, []);

  const resumeSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
      }
    }
  }, []);

  const speak = useCallback((text, messageId = 'global', onEnd = null) => {
    if (!isSynthesisSupported || !text) return;

    // Immediately stop any ongoing speech to prevent overlapping
    stopSpeech();

    const spokenText = cleanTextForSpeech(text);
    if (!spokenText) return;

    const utterance = new SpeechSynthesisUtterance(spokenText);
    currentUtteranceRef.current = utterance;
    onSpeechEndCallbackRef.current = onEnd;

    // Resolve voice style parameters
    const styleObj = VOICE_STYLES.find((s) => s.id === voiceStyle) || VOICE_STYLES[0];
    utterance.pitch = styleObj.pitch || 1.0;
    utterance.rate = (speed || 1.0) * (styleObj.rateMod || 1.0);
    if (styleObj.volume) utterance.volume = styleObj.volume;

    // Resolve selected voice or matching accent voice
    const voices = availableVoices.length > 0 ? availableVoices : (window.speechSynthesis.getVoices() || []);
    let chosenVoice = null;

    if (selectedVoiceURI) {
      chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceURI);
    }
    if (!chosenVoice) {
      chosenVoice = voices.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(accent.toLowerCase())) ||
                    voices.find((v) => v.lang.toLowerCase().startsWith(accent.split('-')[0].toLowerCase()));
    }
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }
    utterance.lang = accent;

    // Event Handlers
    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      setCurrentlySpeakingId(messageId);
      setSpeakingText(spokenText);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      setCurrentlySpeakingId(null);
      setSpeakingText('');
      if (onSpeechEndCallbackRef.current) {
        onSpeechEndCallbackRef.current();
        onSpeechEndCallbackRef.current = null;
      }
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      setIsSpeaking(false);
      setIsPaused(false);
      setCurrentlySpeakingId(null);
      setSpeakingText('');
      if (onSpeechEndCallbackRef.current) {
        onSpeechEndCallbackRef.current();
        onSpeechEndCallbackRef.current = null;
      }
    };

    window.speechSynthesis.speak(utterance);
  }, [isSynthesisSupported, availableVoices, selectedVoiceURI, accent, voiceStyle, speed, stopSpeech]);

  // ─── Voice Preview Helper ──────────────────────────────────────────────────
  const previewVoice = useCallback((overrideSettings = {}) => {
    const testAccent = overrideSettings.accent || accent;
    const testStyle = overrideSettings.voiceStyle || voiceStyle;
    const testSpeed = overrideSettings.speed !== undefined ? overrideSettings.speed : speed;
    const testURI = overrideSettings.selectedVoiceURI || selectedVoiceURI;

    const accentObj = ACCENTS.find((a) => a.code === testAccent) || ACCENTS[0];
    const previewMessage = `Hello! I am your Smarttopia AI Tutor speaking in ${accentObj.label}. Let's master technical concepts together!`;

    stopSpeech();

    const utterance = new SpeechSynthesisUtterance(previewMessage);
    const styleObj = VOICE_STYLES.find((s) => s.id === testStyle) || VOICE_STYLES[0];
    utterance.pitch = styleObj.pitch || 1.0;
    utterance.rate = (testSpeed || 1.0) * (styleObj.rateMod || 1.0);
    utterance.lang = testAccent;

    const voices = availableVoices.length > 0 ? availableVoices : (window.speechSynthesis.getVoices() || []);
    let voice = voices.find((v) => v.voiceURI === testURI);
    if (!voice) {
      voice = voices.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(testAccent.toLowerCase()));
    }
    if (voice) utterance.voice = voice;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setCurrentlySpeakingId('preview');
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setCurrentlySpeakingId(null);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setCurrentlySpeakingId(null);
    };

    window.speechSynthesis.speak(utterance);
  }, [accent, voiceStyle, speed, selectedVoiceURI, availableVoices, stopSpeech]);

  // ─── Speech Recognition (Voice Input / STT) ────────────────────────────────
  const startListening = useCallback((onFinalResult, onError) => {
    if (!isRecognitionSupported) {
      const err = 'Speech recognition is not supported in this browser. Please use Google Chrome, Edge, or Safari.';
      setRecognitionError(err);
      if (onError) onError(err);
      return;
    }

    // Stop speaking if currently speaking
    stopSpeech();

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = accent || 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setRecognitionError(null);
        setInterimTranscript('');
      };

      recognition.onresult = (event) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcriptPiece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcriptPiece;
          } else {
            interim += transcriptPiece;
          }
        }

        setInterimTranscript(interim || final);

        if (final && onFinalResult) {
          onFinalResult(final.trim());
        }
      };

      recognition.onerror = (event) => {
        console.warn('SpeechRecognition error:', event.error);
        let errorMsg = 'Could not recognize speech. Please try again.';
        if (event.error === 'not-allowed') {
          errorMsg = 'Microphone permission denied. Please allow microphone access in your browser.';
        } else if (event.error === 'no-speech') {
          errorMsg = 'No speech detected. Please speak clearly into your microphone.';
        }
        setRecognitionError(errorMsg);
        setIsListening(false);
        if (onError) onError(errorMsg);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
      setRecognitionError(err.message || 'Microphone error.');
      if (onError) onError(err.message);
    }
  }, [isRecognitionSupported, accent, stopSpeech]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      setIsListening(false);
    }
  }, []);

  return (
    <VoiceContext.Provider
      value={{
        // Configuration
        accent,
        setAccent: (val) => { setAccent(val); saveSettings({ accent: val }); },
        language,
        setLanguage: (val) => { setLanguage(val); saveSettings({ language: val }); },
        voiceStyle,
        setVoiceStyle: (val) => { setVoiceStyle(val); saveSettings({ voiceStyle: val }); },
        speed,
        setSpeed: (val) => { setSpeed(val); saveSettings({ speed: val }); },
        selectedVoiceURI,
        setSelectedVoiceURI: (val) => { setSelectedVoiceURI(val); saveSettings({ selectedVoiceURI: val }); },
        autoSpeak,
        setAutoSpeak: (val) => { setAutoSpeak(val); saveSettings({ autoSpeak: val }); },
        continuousConversation,
        setContinuousConversation: (val) => { setContinuousConversation(val); saveSettings({ continuousConversation: val }); },

        // Available voices
        availableVoices,
        isSynthesisSupported,
        isRecognitionSupported,

        // Speech output
        speak,
        stopSpeech,
        pauseSpeech,
        resumeSpeech,
        previewVoice,
        isSpeaking,
        isPaused,
        currentlySpeakingId,
        speakingText,

        // Speech recognition
        startListening,
        stopListening,
        isListening,
        interimTranscript,
        recognitionError,
        setRecognitionError,
      }}
    >
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  return useContext(VoiceContext);
}
