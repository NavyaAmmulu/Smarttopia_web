import React from "react";
import { X, Volume2, Mic, Play } from "lucide-react";
import {
  useVoice,
  ACCENTS,
  VOICE_STYLES,
  SPEECH_SPEEDS
} from "../context/VoiceContext";

function VoiceSettingsModal({ isOpen, onClose }) {
  const {
    accent,
    setAccent,
    language,
    setLanguage,
    voiceStyle,
    setVoiceStyle,
    speed,
    setSpeed,
    selectedVoiceURI,
    setSelectedVoiceURI,
    autoSpeak,
    setAutoSpeak,
    continuousConversation,
    setContinuousConversation,
    availableVoices,
    isSynthesisSupported,
    isRecognitionSupported,
    speak,
    stopSpeech
  } = useVoice();

  if (!isOpen) return null;

  const handleAccentChange = (e) => {
    const selected = ACCENTS.find(
      (item) => item.code === e.target.value
    );

    if (selected) {
      setAccent(selected.code);
      setLanguage(selected.lang);
    }
  };

  const handlePreview = () => {
    stopSpeech();
    speak("Hello! Welcome to Smarttopia AI Learning.");
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Voice Settings
            </h2>
            <p className="text-sm text-gray-500">
              Customize your AI tutor voice
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X size={22} />
          </button>
        </div>

        {!isSynthesisSupported && (
          <p className="mb-4 rounded-lg bg-yellow-100 p-3 text-sm text-yellow-800">
            Speech output is not supported in this browser.
          </p>
        )}

        {/* Accent */}
        <div className="mb-5">
          <label className="mb-2 block font-semibold text-gray-800 dark:text-white">
            Language & Accent
          </label>

          <select
            value={accent}
            onChange={handleAccentChange}
            className="w-full rounded-lg border border-gray-300 bg-transparent p-3 text-gray-800 dark:border-gray-700 dark:text-white"
          >
            {ACCENTS.map((item) => (
              <option key={item.code} value={item.code}>
                {item.flag} {item.label}
              </option>
            ))}
          </select>
        </div>

        {/* Voice Style */}
        <div className="mb-5">
          <label className="mb-2 block font-semibold text-gray-800 dark:text-white">
            Voice Style
          </label>

          <select
            value={voiceStyle}
            onChange={(e) => setVoiceStyle(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-transparent p-3 text-gray-800 dark:border-gray-700 dark:text-white"
          >
            {VOICE_STYLES.map((style) => (
              <option key={style.id} value={style.id}>
                {style.name}
              </option>
            ))}
          </select>
        </div>

        {/* Available voices */}
        <div className="mb-5">
          <label className="mb-2 block font-semibold text-gray-800 dark:text-white">
            Available Voices
          </label>

          <select
            value={selectedVoiceURI || ""}
            onChange={(e) =>
              setSelectedVoiceURI(e.target.value || null)
            }
            className="w-full rounded-lg border border-gray-300 bg-transparent p-3 text-gray-800 dark:border-gray-700 dark:text-white"
          >
            <option value="">Default Voice</option>

            {availableVoices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name} ({voice.lang})
              </option>
            ))}
          </select>
        </div>

        {/* Speech Speed */}
        <div className="mb-5">
          <label className="mb-2 block font-semibold text-gray-800 dark:text-white">
            Speech Speed
          </label>

          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-full rounded-lg border border-gray-300 bg-transparent p-3 text-gray-800 dark:border-gray-700 dark:text-white"
          >
            {SPEECH_SPEEDS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {/* Auto Speak */}
        <label className="mb-4 flex items-center justify-between text-gray-800 dark:text-white">
          <span>
            <Volume2 className="mr-2 inline" size={18} />
            Auto Speak
          </span>

          <input
            type="checkbox"
            checked={autoSpeak}
            onChange={(e) => setAutoSpeak(e.target.checked)}
          />
        </label>

        {/* Continuous Conversation */}
        <label className="mb-5 flex items-center justify-between text-gray-800 dark:text-white">
          <span>
            <Mic className="mr-2 inline" size={18} />
            Continuous Conversation
          </span>

          <input
            type="checkbox"
            checked={continuousConversation}
            onChange={(e) =>
              setContinuousConversation(e.target.checked)
            }
          />
        </label>

        {!isRecognitionSupported && (
          <p className="mb-4 text-sm text-yellow-600">
            Voice recognition is not supported in this browser.
          </p>
        )}

        {/* Preview */}
        <button
          onClick={handlePreview}
          disabled={!isSynthesisSupported}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 p-3 font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play size={18} />
          Preview Voice
        </button>
      </div>
    </div>
  );
}

export default VoiceSettingsModal;