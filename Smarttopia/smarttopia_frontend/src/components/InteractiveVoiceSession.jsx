import React, { useEffect, useState } from "react";
import { Mic, MicOff, X, Volume2, Loader2, Send } from "lucide-react";
import { useVoice } from "../context/VoiceContext";
import { sendMessage } from "../services/aiApi";

function InteractiveVoiceSession({
  isOpen,
  onClose,
  subject,
  onNewMessage
}) {
  const {
    startListening,
    stopListening,
    isListening,
    interimTranscript,
    recognitionError,
    setRecognitionError,
    speak,
    stopSpeech,
    isSpeaking
  } = useVoice();

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversation, setConversation] = useState([]);

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      stopSpeech();
      setInput("");
      setConversation([]);
    }

    return () => {
      stopListening();
      stopSpeech();
    };
  }, [isOpen]);

  useEffect(() => {
    if (interimTranscript) {
      setInput(interimTranscript);
    }
  }, [interimTranscript]);

  if (!isOpen) return null;

  const subjectId = subject?.id || subject || "ai";

  const handleMicrophone = () => {
    if (isListening) {
      stopListening();
    } else {
      setRecognitionError(null);
      startListening();
    }
  };

  const handleSend = async () => {
    const text = input.trim();

    if (!text || loading) return;

    stopListening();
    stopSpeech();
    setLoading(true);
    setInput("");

    try {
      const historyTurns = conversation.map((item) => ({
        role: item.role,
        content: item.content
      }));

      const res = await sendMessage(
        text,
        subjectId,
        "chat",
        historyTurns,
        "Beginner"
      );

      const aiText = res.response || res.reply;

      if (!aiText) {
        throw new Error("AI did not return a response.");
      }

      setConversation((prev) => [
        ...prev,
        { role: "user", content: text },
        { role: "assistant", content: aiText }
      ]);

      onNewMessage?.(text, aiText);

      speak(aiText);
    } catch (error) {
      console.error("Voice session error:", error);
      setInput(text);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900">

        <div className="flex items-center justify-between border-b p-5 dark:border-gray-700">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Smarttopia AI Voice Tutor
            </h2>
            <p className="text-sm text-gray-500">
              Interactive voice learning session
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6">

          <div className="mb-6 flex flex-col items-center">
            <div className={`mb-4 flex h-24 w-24 items-center justify-center rounded-full ${
              isListening
                ? "bg-red-100 text-red-600 animate-pulse"
                : "bg-violet-100 text-violet-600"
            }`}>
              {isListening ? <Mic size={42} /> : <Volume2 size={42} />}
            </div>

            <p className="font-semibold text-gray-800 dark:text-white">
              {loading
                ? "AI is thinking..."
                : isListening
                ? "Listening..."
                : isSpeaking
                ? "AI is speaking..."
                : "Ready to talk"}
            </p>
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Speak or type your question here..."
            rows={4}
            className="mb-4 w-full resize-none rounded-xl border border-gray-300 bg-transparent p-4 text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:text-white"
          />

          {recognitionError && (
            <p className="mb-3 text-sm text-red-500">
              {recognitionError}
            </p>
          )}

          <div className="flex gap-3">

            <button
              onClick={handleMicrophone}
              disabled={loading}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl p-3 font-semibold text-white ${
                isListening
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-violet-600 hover:bg-violet-700"
              }`}
            >
              {isListening ? <MicOff size={19} /> : <Mic size={19} />}
              {isListening ? "Stop Listening" : "Start Listening"}
            </button>

            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 p-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={19} className="animate-spin" />
              ) : (
                <Send size={19} />
              )}
              Send
            </button>

          </div>

          <button
            onClick={stopSpeech}
            className="mt-4 w-full rounded-xl border border-gray-300 p-3 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-white dark:hover:bg-gray-800"
          >
            Stop AI Voice
          </button>

        </div>
      </div>
    </div>
  );
}

export default InteractiveVoiceSession;