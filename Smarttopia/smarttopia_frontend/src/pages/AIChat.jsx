import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Send, Sparkles, PanelLeftOpen, PanelLeftClose,
  MessageSquare, Plus, Trash2, RotateCcw,
  Brain, Code, BarChart3, Cloud, Shield, Cpu, Globe, GitBranch,
  BookOpen, Bug, Search, Feather, AlertCircle, Mic, MicOff,
  Sliders, Headphones
} from 'lucide-react';

import ChatMessage from '../components/AIChatMessage';
import VoiceSettingsModal from '../components/VoiceSettingsModal';
import InteractiveVoiceSession from '../components/InteractiveVoiceSession';

import {
  getCourses,
  sendMessage,
  checkServerHealth,

} from "../services/aiApi";

import { useVoice, ACCENTS } from '../context/VoiceContext';

const iconMap = {
  ai: Brain,
  python: Code,
  'data-science': BarChart3,
  cloud: Cloud,
  cybersecurity: Shield,
  'machine-learning': Cpu,
  'web-dev': Globe,
  devops: GitBranch,
};

const STORAGE_KEY = 'smarttopia_ai_chat_sessions';

export default function Chat() {
  // Existing route parameter key is kept for compatibility.
  const { subject: routeCourse } = useParams();

  const navigate = useNavigate();
  const location = useLocation();

  // Voice Context
  const {
    accent,
    autoSpeak,
    speak,
    stopSpeech,
    startListening,
    stopListening,
    isListening,
  } = useVoice();

  // Course States

  // Course States

  const [courses, setCourses] = useState([]);

  const [selectedCourse, setSelectedCourse] = useState(
    routeCourse || 'ai'
  );

  const [learningMode, setLearningMode] = useState('chat');
  const [studentLevel, setStudentLevel] = useState('Beginner');

  // Chat States
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [serverStatus, setServerStatus] = useState({
    status: 'checking',
    mode: 'demo'
  });

  const [errorBanner, setErrorBanner] = useState(null);

  // Voice Modals
  const [isVoiceSettingsOpen, setIsVoiceSettingsOpen] = useState(false);
  const [isVoiceSessionOpen, setIsVoiceSessionOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const hasTriggeredAutoPrompt = useRef(false);

  const currentAccentObj =
    ACCENTS.find((a) => a.code === accent) || ACCENTS[0];

  // Load Courses and Server Health
  useEffect(() => {
    let isMounted = true;

    const loadCourses = async () => {
      try {
        const data = await getCourses();

        if (!isMounted || !data || data.length === 0) return;

        const formattedCourses = data.map((course) => ({
          ...course,
          shortName: course.name || course.title,
          color: "from-violet-500 to-purple-600",
          starterPrompts: course.starterPrompts || []
        }));

        
        setCourses(formattedCourses);

        // Keep General Chat as the default.
        // Do not automatically select the first enrolled course.

        if (routeCourse) {
          setSelectedCourse(String(routeCourse));
        } else {
          setSelectedCourse('ai');
        }
      } catch (error) {
        console.error("Course loading error:", error);
      }
    };

    loadCourses();

    checkServerHealth()
      .then((status) => {
        if (isMounted) setServerStatus(status);
      })
      .catch((error) => {
        console.error("Server health error:", error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Sync Course with Route
  useEffect(() => {
    if (routeCourse && routeCourse !== selectedCourse) {
      setSelectedCourse(routeCourse);
    }
  }, [routeCourse]);

  // Load Chat Sessions
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (stored) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);

          const latest = parsed[0];

          setCurrentSessionId(latest.id);
          setMessages(latest.messages || []);

          // Support both old and new session formats.
          const savedCourseId =
            latest.courseId ?? latest.subject;

          if (savedCourseId !== undefined && savedCourseId !== null) {
            setSelectedCourse(String(savedCourseId));
          }

          return;
        }
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }

    startNewChat();
  }, []);

  // Handle Auto Prompt from Dashboard
  useEffect(() => {
    if (
      location.state?.autoPrompt &&
      !hasTriggeredAutoPrompt.current
    ) {
      hasTriggeredAutoPrompt.current = true;

      const promptText = location.state.autoPrompt;
      const mode = location.state.mode || 'step-by-step';

      setLearningMode(mode);
      handleSend(promptText, mode);
    }
  }, [location.state]);

  // Auto Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  }, [messages, isLoading]);

  // Save Sessions
  const saveSessionsToStorage = (updatedSessions) => {
    setSessions(updatedSessions);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedSessions)
      );
    } catch (error) {
      console.error('Failed to save chat history:', error);
    }
  };

  // Start New Chat
  const startNewChat = (courseId = selectedCourse) => {
    stopSpeech();

    const newSession = {
      id: 'session_' + Date.now(),
      title: 'New Conversation',
      courseId,
      mode: learningMode,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = [
      newSession,
      ...sessions.filter(
        (session) =>
          session.messages && session.messages.length > 0
      )
    ];

    saveSessionsToStorage(updated);

    setCurrentSessionId(newSession.id);
    setSelectedCourse(courseId);
    setMessages([]);
    setErrorBanner(null);
    setInput('');

    if (sidebarOpen) {
      setSidebarOpen(false);
    }
  };

  // Select Existing Chat
  const selectSession = (session) => {
    stopSpeech();

    setCurrentSessionId(session.id);

    const savedCourseId =
      session.courseId ?? session.subject ?? 'ai';

    setSelectedCourse(String(savedCourseId));
    setLearningMode(session.mode || 'chat');
    setMessages(session.messages || []);
    setErrorBanner(null);
    setSidebarOpen(false);
  };

  // Change Course
  const handleCourseChange = (courseId) => {
    stopSpeech();

    const id = String(courseId);

    setSelectedCourse(id);

    // Keep existing route structure.
    navigate(`/chat/${id}`);

    if (messages.length === 0 && currentSessionId) {
      const updated = sessions.map((session) =>
        session.id === currentSessionId
          ? {
            ...session,
            courseId: id,
            subject: undefined
          }
          : session
      );

      saveSessionsToStorage(updated);
    } else {
      startNewChat(id);
    }

    setSidebarOpen(false);
  };

  // Clear Current Chat
  const handleClearCurrentChat = () => {
    stopSpeech();

    if (!currentSessionId) return;

    setMessages([]);
    setErrorBanner(null);

    const updated = sessions.map((session) =>
      session.id === currentSessionId
        ? {
          ...session,
          messages: [],
          title: 'New Conversation',
          updatedAt: new Date().toISOString()
        }
        : session
    );

    saveSessionsToStorage(updated);
  };

  // Delete Chat Session
  const handleDeleteSession = (event, sessionId) => {
    event.stopPropagation();

    stopSpeech();

    const updated = sessions.filter(
      (session) => session.id !== sessionId
    );

    saveSessionsToStorage(updated);

    if (currentSessionId === sessionId) {
      if (updated.length > 0) {
        selectSession(updated[0]);
      } else {
        startNewChat(selectedCourse);
      }
    }
  };

  // Clear All History
  const handleClearAllHistory = () => {
    if (window.confirm('Clear all conversation history?')) {
      stopSpeech();

      localStorage.removeItem(STORAGE_KEY);

      setSessions([]);
      startNewChat(selectedCourse);
    }
  };

  // Send Message
  const handleSend = async (
    messageText = input,
    overrideMode = learningMode
  ) => {
    const text = (messageText || '').trim();

    if (!text || isLoading) return;

    setErrorBanner(null);

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    const userMsg = {
      id: 'msg_' + Date.now(),
      role: 'user',
      content: text,
      timestamp: nowTime,
    };

    const newMessages = [...messages, userMsg];

    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const isFirstMessage = messages.length === 0;

    const sessionTitle = isFirstMessage
      ? text.length > 32
        ? text.slice(0, 32) + '...'
        : text
      : undefined;

    try {
      const historyTurns = newMessages.map((message) => ({
        role: message.role,
        content: message.content,
      }));

      // Pass selected LMS course ID to existing API function.
      const res = await sendMessage(
        text,
        selectedCourse,
        overrideMode,
        historyTurns,
        studentLevel
      );

      const aiMsg = {
        id: 'msg_ai_' + Date.now(),
        role: 'ai',
        content: res.response,
        model: res.model || 'Gemini 2.5 Flash',
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        }),
      };

      const finalMessages = [...newMessages, aiMsg];

      setMessages(finalMessages);

      const updated = sessions.map((session) => {
        if (session.id === currentSessionId) {
          return {
            ...session,
            title: sessionTitle || session.title || 'Conversation',
            courseId: selectedCourse,
            subject: undefined,
            mode: overrideMode,
            messages: finalMessages,
            updatedAt: new Date().toISOString(),
          };
        }

        return session;
      });

      saveSessionsToStorage(updated);

      // Auto Speak
      if (autoSpeak) {
        speak(res.response, aiMsg.id);
      }

    } catch (error) {
      console.error('Chat error:', error);

      setErrorBanner(
        error.message ||
        'Unable to get response from AI tutor. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Voice Recognition
  const handleToggleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(
        (finalSpeechText) => {
          if (finalSpeechText) {
            setInput((previous) =>
              previous
                ? `${previous} ${finalSpeechText}`
                : finalSpeechText
            );
          }
        },
        (errorMessage) => {
          setErrorBanner(errorMessage);
        }
      );
    }
  };

  // Enter Key
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  // Input Change
  const handleInputChange = (event) => {
    setInput(event.target.value);

    event.target.style.height = 'auto';

    event.target.style.height =
      Math.min(event.target.scrollHeight, 160) + 'px';
  };

  // Current Selected Course
  const currentCourseObj =
    courses.find(
      (course) =>
        String(course.id) === String(selectedCourse)
    ) ||
    courses[0] ||
    {};

  const CourseIcon =
    iconMap[currentCourseObj.id] || BookOpen;

  const starterPrompts =
    currentCourseObj.starterPrompts || [];

  return (
    <div className="font-ai h-[calc(100vh-4rem)] flex overflow-hidden bg-gray-50/50 dark:bg-gray-950 relative">

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:relative inset-y-0 left-0 z-40 w-72 sm:w-80 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${sidebarOpen
            ? 'translate-x-0 shadow-2xl'
            : '-translate-x-full'
          }`}
      >

        {/* New Chat */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 space-y-3">

          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Smarttopia Workspace
            </span>

            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded text-gray-400 hover:text-gray-700"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => startNewChat(selectedCourse)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-medium text-xs text-white bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 shadow-md shadow-primary-500/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

        </div>

        {/* My Courses */}
        <div className="p-3.5 border-b border-gray-200 dark:border-gray-800">

          <div className="flex items-center justify-between mb-2 px-1">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              My Courses
            </h3>

            <span className="text-[10px] text-violet-500 font-bold px-1.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/30">
              24/7 AI
            </span>
          </div>

          <div className="space-y-1 max-h-52 overflow-y-auto pr-1">

            {courses.map((course) => {
              const Icon = iconMap[course.id] || BookOpen;

              const isSelected =
                String(selectedCourse) === String(course.id);

              return (
                <button
                  key={course.id}
                  onClick={() => handleCourseChange(course.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-all ${isSelected
                      ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 shadow-xs'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 flex-shrink-0 ${isSelected
                        ? 'text-violet-600 dark:text-violet-400'
                        : ''
                      }`}
                  />

                  <span className="truncate">
                    {course.shortName || course.name}
                  </span>
                </button>
              );
            })}

          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-1.5">

          <div className="flex items-center justify-between mb-1.5 px-1">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Chat History
            </h3>

            {sessions.length > 0 && (
              <span className="text-[10px] text-gray-400">
                {sessions.length} chats
              </span>
            )}
          </div>

          {sessions.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-xs">
              No conversations yet. Ask your tutor anything!
            </div>
          ) : (
            sessions.map((session) => {
              const isActive =
                session.id === currentSessionId;

              const SessIcon = MessageSquare;

              return (
                <div
                  key={session.id}
                  onClick={() => selectSession(session)}
                  className={`group relative flex items-center justify-between p-2.5 rounded-xl cursor-pointer text-xs transition-all ${isActive
                      ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-medium border border-primary-200/50 dark:border-primary-800/40'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                >

                  <div className="flex items-center gap-2 min-w-0 pr-6">
                    <SessIcon className="w-3.5 h-3.5 flex-shrink-0 text-gray-400 group-hover:text-primary-500" />

                    <span className="truncate">
                      {session.title || 'Conversation'}
                    </span>
                  </div>

                  <button
                    onClick={(event) =>
                      handleDeleteSession(event, session.id)
                    }
                    title="Delete chat"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-gray-400 hover:text-red-600 transition-all absolute right-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                </div>
              );
            })
          )}

        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 text-xs space-y-2">

          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-gray-800 border border-gray-200/60 dark:border-gray-700/60">

            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${serverStatus.mode === 'live'
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-amber-500'
                  }`}
              />

              <span className="text-[11px] text-gray-600 dark:text-gray-300 font-medium">
                {serverStatus.mode === 'live'
                  ? 'Live Gemini AI'
                  : 'Demo Tutor Engine'}
              </span>
            </div>

            <span className="text-[10px] text-gray-400 uppercase tracking-wider">
              {serverStatus.status === 'ok' ? 'Online' : 'Local'}
            </span>

          </div>

          {sessions.length > 0 && (
            <button
              onClick={handleClearAllHistory}
              className="w-full flex items-center justify-center gap-1.5 py-1 text-[11px] text-gray-500 hover:text-red-600 dark:text-gray-400 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear All History</span>
            </button>
          )}

        </div>
      </aside>

      {/* Main Chat Workspace */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-gray-900 relative">

        {/* Header */}
        <header className="border-b border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md sticky top-0 z-10 px-4 py-2.5 space-y-2">

          <div className="flex items-center justify-between">

            <div className="flex items-center gap-3 min-w-0">

              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <PanelLeftOpen className="w-5 h-5" />
              </button>

              <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${currentCourseObj.color || 'from-violet-500 to-purple-600'} flex items-center justify-center text-white shadow-xs flex-shrink-0`}>
                <CourseIcon className="w-4 h-4" />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white truncate">
                  {currentCourseObj.name || 'Course'} AI Tutor
                </h2>

                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate hidden sm:block">
                  {currentCourseObj.description}
                </p>
              </div>

            </div>

            {/* Voice Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">

              <button
                onClick={() => setIsVoiceSessionOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-700 hover:to-cyan-700 shadow-sm shadow-violet-500/20 transition-all hover:scale-105 active:scale-95"
                title="Start Hands-Free Voice Dialogue"
              >
                <Headphones className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Voice Session</span>
              </button>

              <button
                onClick={() => setIsVoiceSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                title="Voice & Accent Preferences"
              >
                <span className="text-sm">
                  {currentAccentObj.flag}
                </span>

                <Sliders className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {messages.length > 0 && (
                <button
                  onClick={handleClearCurrentChat}
                  title="Clear conversation"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              )}

              <button
                onClick={() => startNewChat(selectedCourse)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-white bg-gradient-to-r from-primary-600 to-accent-600 hover:shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>

            </div>
          </div>

          {/* Learning Modes */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">

            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider pr-1">
              Mode:
            </span>

            {[
              { id: 'chat', label: 'General Chat', icon: MessageSquare },
              { id: 'step-by-step', label: 'Step-by-Step Teaching', icon: BookOpen },
              { id: 'explain-code', label: 'Explain Code', icon: Search },
              { id: 'debug', label: 'Debug Error', icon: Bug },
              { id: 'simplify', label: 'Explain Simpler (ELI5)', icon: Feather },
            ].map((mode) => {
              const MIcon = mode.icon;
              const isActive = learningMode === mode.id;

              return (
                <button
                  key={mode.id}
                  onClick={() => setLearningMode(mode.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full whitespace-nowrap text-xs font-medium transition-all ${isActive
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                >
                  <MIcon className="w-3 h-3" />
                  <span>{mode.label}</span>
                </button>
              );
            })}

          </div>
        </header>

        {/* Error Notification */}
        {errorBanner && (
          <div className="bg-red-50 dark:bg-red-950/60 border-b border-red-200 dark:border-red-800 px-4 py-2 flex items-center justify-between text-xs text-red-700 dark:text-red-300">

            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span>{errorBanner}</span>
            </div>

            <button
              onClick={() => setErrorBanner(null)}
              className="font-bold text-sm"
            >
              ×
            </button>

          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-5">

          {messages.length === 0 && !isLoading && (
            <div className="max-w-2xl mx-auto py-8 sm:py-12 text-center animate-fade-in">

              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${currentCourseObj.color || 'from-violet-500 to-purple-600'} flex items-center justify-center mx-auto mb-4 text-white shadow-lg shadow-violet-500/20`}>
                <CourseIcon className="w-8 h-8" />
              </div>

              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                Smarttopia {currentCourseObj.name || 'Course'} AI Tutor
              </h3>

              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-2 max-w-md mx-auto leading-relaxed">
                {currentCourseObj.description}
              </p>

              {/* Voice Mode */}
              <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-violet-50 to-cyan-50 dark:from-violet-950/30 dark:to-cyan-950/30 border border-violet-200 dark:border-violet-800/60 flex items-center justify-between max-w-md mx-auto">

                <div className="text-left">
                  <div className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <Headphones className="w-4 h-4 text-violet-600" />
                    <span>Try Hands-Free Voice Mode</span>
                  </div>

                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Speak your doubts and listen to natural spoken explanations.
                  </p>
                </div>

                <button
                  onClick={() => setIsVoiceSessionOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-xs"
                >
                  Start Voice
                </button>

              </div>

              {/* Starter Prompts */}
              <div className="mt-8 text-left space-y-2">

                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block px-1 text-center">
                  Suggested topics to explore:
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

                  {starterPrompts.map((prompt, index) => (
                    <button
                      key={index}
                      onClick={() => handleSend(prompt)}
                      className="p-3.5 rounded-xl text-left text-xs bg-gray-50 dark:bg-gray-800/80 hover:bg-violet-50 dark:hover:bg-violet-950/40 border border-gray-200/80 dark:border-gray-700/80 hover:border-violet-300 text-gray-700 dark:text-gray-300 transition-all flex items-start gap-2.5 group"
                    >
                      <Sparkles className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                      <span className="leading-snug">{prompt}</span>
                    </button>
                  ))}

                </div>
              </div>

            </div>
          )}

          {/* Chat Messages */}
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              subjectName={currentCourseObj.name || 'Course'}
            />
          ))}

          {/* Loading Animation */}
          {isLoading && (
            <div className="flex items-start gap-3 animate-fade-in">

              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-md shadow-violet-500/20">
                <Sparkles className="w-4 h-4 text-white" />
              </div>

              <div className="bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700/80 rounded-2xl rounded-tl-sm px-4 py-3 shadow-xs">

                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: '300ms' }} />

                  <span className="text-xs text-gray-400 ml-2">
                    Smarttopia Tutor is crafting your explanation...
                  </span>
                </div>

              </div>
            </div>
          )}

          <div ref={messagesEndRef} />

        </div>

        {/* Chat Input */}
        <div className="border-t border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md p-3 sm:p-4">

          <div className="max-w-4xl mx-auto space-y-1.5">

            {/* Listening Banner */}
            {isListening && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 text-xs text-red-600 dark:text-red-300 animate-pulse">

                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />

                  <span>
                    Listening for your question in {currentAccentObj.label}... Speak now!
                  </span>
                </div>

                <button
                  onClick={stopListening}
                  className="underline text-[11px] font-semibold"
                >
                  Done
                </button>

              </div>
            )}

            <div className="relative flex items-end gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-violet-500/40 focus-within:border-violet-500 transition-all">

              {/* Microphone */}
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                disabled={isLoading}
                title={
                  isListening
                    ? 'Stop listening'
                    : 'Speak your question (Voice Input)'
                }
                className={`p-2.5 rounded-xl flex-shrink-0 transition-all ${isListening
                    ? 'bg-red-500 text-white shadow-md shadow-red-500/30 animate-pulse'
                    : 'text-gray-500 hover:text-violet-600 dark:text-gray-400 dark:hover:text-violet-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
              >
                {isListening
                  ? <MicOff className="w-4 h-4" />
                  : <Mic className="w-4 h-4" />}
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={
                  isListening
                    ? 'Listening to speech...'
                    : `Ask ${currentCourseObj.name || 'Course'} Tutor anything (Enter to send, Shift+Enter for newline)...`
                }
                rows={1}
                disabled={isLoading}
                className="w-full bg-transparent border-0 resize-none outline-none text-xs sm:text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 min-h-[40px] max-h-[160px] py-2 px-1 leading-relaxed"
              />

              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
                className="p-2.5 rounded-xl text-white bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 shadow-md shadow-primary-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>

            </div>

            <div className="flex items-center justify-between text-[11px] text-gray-400 px-2 mt-1">

              <span>
                Mode: <strong>{learningMode}</strong>
                {' '}• Voice: <strong>{currentAccentObj.label}</strong>
              </span>

              <button
                onClick={() => setIsVoiceSettingsOpen(true)}
                className="hover:underline text-violet-500 font-medium"
              >
                Change Voice Settings
              </button>

            </div>
          </div>
        </div>

      </div>

      {/* Floating Voice Button */}
      <button
        onClick={() => setIsVoiceSessionOpen(true)}
        className="fixed bottom-20 right-6 z-30 p-3.5 rounded-2xl bg-gradient-to-r from-violet-600 via-primary-600 to-cyan-500 text-white shadow-xl shadow-violet-600/30 hover:scale-110 active:scale-95 transition-all flex items-center gap-2 group"
        title="Start Hands-Free Voice Dialogue"
      >
        <Headphones className="w-5 h-5 group-hover:animate-bounce" />
        <span className="text-xs font-bold hidden md:inline pr-1">
          Talk to Tutor
        </span>
      </button>

      {/* Voice Settings Modal */}
      <VoiceSettingsModal
        isOpen={isVoiceSettingsOpen}
        onClose={() => setIsVoiceSettingsOpen(false)}
      />

      {/* Interactive Voice Session */}
      <InteractiveVoiceSession
        isOpen={isVoiceSessionOpen}
        onClose={() => setIsVoiceSessionOpen(false)}
        subject={selectedCourse}
        onNewMessage={(userText, aiText) => {
          const userMsg = {
            id: 'msg_' + Date.now(),
            role: 'user',
            content: userText,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            }),
          };

          const aiMsg = {
            id: 'msg_ai_' + (Date.now() + 1),
            role: 'ai',
            content: aiText,
            model: 'Gemini 2.5 Flash',
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            }),
          };

          setMessages((previous) => [
            ...previous,
            userMsg,
            aiMsg
          ]);
        }}
      />

    </div>
  );
}