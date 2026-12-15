import { useState } from 'react';
import {
  Sparkles,
  User,
  Copy,
  Check,
  Terminal,
  Volume2,
  VolumeX,
  Pause,
  RotateCcw,
} from 'lucide-react';

import ReactMarkdown from 'react-markdown';
import { useVoice, ACCENTS } from '../context/VoiceContext';

export default function ChatMessage({ message, subjectName }) {
  const isAI = message.role === 'ai';

  const [copied, setCopied] = useState(false);

  const {
    speak,
    stopSpeech,
    pauseSpeech,
    resumeSpeech,
    isSpeaking,
    isPaused,
    currentlySpeakingId,
    accent,
  } = useVoice();

  const isCurrentSpeaking =
    isSpeaking && currentlySpeakingId === message.id;

  const isCurrentPaused =
    isPaused && currentlySpeakingId === message.id;

  const currentAccentObj =
    ACCENTS.find((a) => a.code === accent) || ACCENTS[0];

  const handleCopyMessage = async () => {
    if (!message.content) return;

    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Copy failed:', error);
    }
  };

  const handleTogglePlay = () => {
    if (isCurrentSpeaking) {
      pauseSpeech();
    } else if (isCurrentPaused) {
      resumeSpeech();
    } else {
      speak(message.content, message.id);
    }
  };

  const handleReplay = () => {
    speak(message.content, message.id);
  };

  return (
    <div
      className={`
        group flex gap-3.5 w-full animate-fade-in
        ${isAI ? 'justify-start' : 'justify-end'}
      `}
    >
      {/* AI Avatar */}
      {isAI && (
        <div className="
          flex-shrink-0
          w-9 h-9
          rounded-2xl
          bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-600
          flex items-center justify-center
          shadow-lg shadow-violet-500/20
          ring-4 ring-violet-50 dark:ring-violet-950/30
          mt-1
        ">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
      )}

      {/* Message Container */}
      <div
        className={`
          flex flex-col min-w-0
          max-w-[90%] sm:max-w-[82%] lg:max-w-[78%]
          ${isAI ? 'items-start' : 'items-end'}
        `}
      >

        {/* AI Header */}
        {isAI && (
          <div className="flex items-center flex-wrap gap-2 mb-2 px-1">

            <span className="
              text-xs font-bold
              text-gray-800 dark:text-gray-100
            ">
              {subjectName
                ? `${subjectName} Tutor`
                : 'Smarttopia AI'}
            </span>

            <span className="
              inline-flex items-center gap-1
              text-[10px] font-semibold
              px-2 py-1 rounded-full
              bg-violet-100 text-violet-700
              dark:bg-violet-900/40 dark:text-violet-300
            ">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
              AI Assistant
            </span>

            {message.model && (
              <span className="
                text-[10px] font-medium
                px-2 py-1 rounded-full
                bg-gray-100 text-gray-500
                dark:bg-gray-800 dark:text-gray-400
              ">
                {message.model}
              </span>
            )}

          </div>
        )}

        {/* Message Bubble */}
        <div
          className={`
            relative w-full min-w-0
            rounded-2xl
            transition-all duration-200
            ${
              isAI
                ? `
                  bg-white dark:bg-gray-900
                  border border-gray-200/80 dark:border-gray-700/80
                  text-gray-800 dark:text-gray-100
                  rounded-tl-md
                  shadow-sm hover:shadow-md
                  ${
                    isCurrentSpeaking
                      ? 'border-violet-400 ring-4 ring-violet-500/10'
                      : ''
                  }
                `
                : `
                  bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600
                  text-white
                  rounded-tr-md
                  shadow-lg shadow-violet-500/15
                `
            }
          `}
        >

          {/* Message Content */}
          <div className="px-4 sm:px-5 py-4">

            {isAI ? (
              <div className="
                chat-markdown
                max-w-none
                break-words
                text-sm
                leading-7
                text-gray-700 dark:text-gray-200
              ">
                <ReactMarkdown
                  components={{
                    code({ className, children, ...props }) {
                      const match =
                        /language-(\w+)/.exec(className || '');

                      const codeString =
                        String(children).replace(/\n$/, '');

                      const isInline =
                        !match && !String(children).includes('\n');

                      if (isInline) {
                        return (
                          <code
                            className="
                              px-1.5 py-0.5
                              rounded-md
                              bg-violet-50 dark:bg-violet-950/50
                              text-violet-700 dark:text-violet-300
                              font-mono text-xs
                              border border-violet-100 dark:border-violet-900
                            "
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      }

                      return (
                        <CodeBlock
                          language={match ? match[1] : 'code'}
                          code={codeString}
                        />
                      );
                    },
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="
                whitespace-pre-wrap
                break-words
                text-sm leading-7
                font-medium
              ">
                {message.content}
              </p>
            )}

          </div>

          {/* Message Footer */}
          <div
            className={`
              flex items-center justify-between
              gap-3 px-4 sm:px-5 py-2.5
              border-t
              ${
                isAI
                  ? 'border-gray-100 dark:border-gray-800'
                  : 'border-white/15'
              }
            `}
          >

            <span
              className={`
                text-[10px] font-medium
                ${
                  isAI
                    ? 'text-gray-400 dark:text-gray-500'
                    : 'text-white/70'
                }
              `}
            >
              {message.timestamp || 'Just now'}
            </span>

            {/* AI Actions */}
            {isAI && (
              <div className="
                flex items-center gap-1
                opacity-70 sm:opacity-60
                group-hover:opacity-100
                transition-opacity
              ">

                {/* Voice Indicator */}
                {isCurrentSpeaking && (
                  <div className="
                    hidden sm:flex
                    items-center gap-1
                    px-2 py-1 mr-1
                    rounded-full
                    bg-violet-50 dark:bg-violet-950/50
                    text-violet-600 dark:text-violet-300
                  ">
                    <span className="w-1 h-2.5 rounded-full bg-violet-500 animate-bounce" />
                    <span className="w-1 h-3.5 rounded-full bg-violet-500 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1 h-2 rounded-full bg-violet-500 animate-bounce [animation-delay:300ms]" />
                    <span className="text-[10px] font-semibold ml-1">
                      Speaking
                    </span>
                  </div>
                )}

                {/* Listen / Pause / Resume */}
                <button
                  onClick={handleTogglePlay}
                  title={
                    isCurrentSpeaking
                      ? 'Pause reading'
                      : isCurrentPaused
                        ? 'Resume reading'
                        : 'Read answer aloud'
                  }
                  className="
                    p-2 rounded-lg
                    text-gray-500 dark:text-gray-400
                    hover:bg-violet-50 hover:text-violet-600
                    dark:hover:bg-violet-950/50 dark:hover:text-violet-300
                    transition-all
                  "
                >
                  {isCurrentSpeaking ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>

                {/* Stop */}
                {(isCurrentSpeaking || isCurrentPaused) && (
                  <button
                    onClick={stopSpeech}
                    title="Stop reading"
                    className="
                      p-2 rounded-lg
                      text-red-500
                      hover:bg-red-50 dark:hover:bg-red-950/40
                      transition-all
                    "
                  >
                    <VolumeX className="w-4 h-4" />
                  </button>
                )}

                {/* Replay */}
                <button
                  onClick={handleReplay}
                  title="Replay answer"
                  className="
                    p-2 rounded-lg
                    text-gray-500 dark:text-gray-400
                    hover:bg-gray-100 dark:hover:bg-gray-800
                    transition-all
                  "
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                {/* Copy */}
                <button
                  onClick={handleCopyMessage}
                  title="Copy response"
                  className="
                    flex items-center gap-1
                    p-2 rounded-lg
                    text-gray-500 dark:text-gray-400
                    hover:bg-gray-100 dark:hover:bg-gray-800
                    transition-all
                  "
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>

              </div>
            )}

          </div>

        </div>

        {/* User Accent */}
        {!isAI && (
          <span className="
            mt-1.5 mr-1
            text-[10px]
            text-gray-400 dark:text-gray-500
          ">
            You
          </span>
        )}

      </div>

      {/* Student Avatar */}
      {!isAI && (
        <div className="
          flex-shrink-0
          w-9 h-9
          rounded-2xl
          bg-gradient-to-br from-gray-200 to-gray-300
          dark:from-gray-700 dark:to-gray-800
          flex items-center justify-center
          border border-gray-200 dark:border-gray-700
          mt-1
        ">
          <User className="w-4 h-4 text-gray-600 dark:text-gray-300" />
        </div>
      )}

    </div>
  );
}


// --------------------------------------------------
// CODE BLOCK
// --------------------------------------------------

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Code copy failed:', error);
    }
  };

  return (
    <div className="
      my-4 overflow-hidden
      rounded-xl
      border border-gray-800
      bg-[#111827]
      shadow-lg shadow-black/10
    ">

      {/* Code Header */}
      <div className="
        flex items-center justify-between
        px-4 py-3
        bg-[#1f2937]
        border-b border-gray-700
      ">

        <div className="
          flex items-center gap-2
          text-xs font-semibold
          uppercase tracking-wider
          text-violet-300
        ">
          <Terminal className="w-4 h-4" />
          {language}
        </div>

        <button
          onClick={handleCopyCode}
          className="
            flex items-center gap-1.5
            px-2.5 py-1.5
            rounded-lg
            text-xs font-medium
            text-gray-300
            hover:text-white
            hover:bg-gray-700
            transition-all
          "
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>

      </div>

      {/* Code Body */}
      <pre className="
        m-0 p-4
        overflow-x-auto
        bg-transparent
        text-gray-200
        text-xs sm:text-sm
        leading-7
        font-mono
        whitespace-pre
      ">
        <code>{code}</code>
      </pre>

    </div>
  );
}