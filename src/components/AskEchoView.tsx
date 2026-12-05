import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { echoApi } from '../services/api.ts';
import {
  AskEchoMessage,
  ConversationThread,
  SupportedLanguage,
} from '../types/echo.ts';
import { ContextInspectorPayload } from './RightIntelligencePanel.tsx';

interface AskEchoViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
  initialQuestion?: string | null;
  onClearInitialQuestion?: () => void;
  defaultLanguage?: SupportedLanguage;
  defaultVoiceReadback?: boolean;
}

const EXAMPLE_QUESTIONS = [
  'What problems occurred in previous projects?',
  'What solutions worked for database connection timeouts?',
  'Which decisions were made about multi-tenant infrastructure and security?',
  'Have we experienced a Kafka consumer rebalance storm before?',
  'Which historical documents are relevant to Redis split-brain failover?',
];

export const AskEchoView: React.FC<AskEchoViewProps> = ({
  onInspect,
  initialQuestion,
  onClearInitialQuestion,
  defaultLanguage = 'en',
  defaultVoiceReadback = false,
}) => {
  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AskEchoMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [attachedFilename, setAttachedFilename] = useState<string | null>(null);
  const [attachedText, setAttachedText] = useState<string | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  // V — Optional Voice Assistant State (Web Speech API where supported)
  const [isListening, setIsListening] = useState(false);
  const [spokenReadbackEnabled, setSpokenReadbackEnabled] = useState(defaultVoiceReadback);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLanguage(defaultLanguage);
  }, [defaultLanguage]);

  useEffect(() => {
    setSpokenReadbackEnabled(defaultVoiceReadback);
  }, [defaultVoiceReadback]);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    if (win.SpeechRecognition || win.webkitSpeechRecognition) {
      setVoiceSupported(true);
    }
    loadThreads();
  }, []);

  useEffect(() => {
    if (initialQuestion && initialQuestion.trim()) {
      const q = initialQuestion.trim();
      onClearInitialQuestion?.();
      handleAsk(q);
    }
  }, [initialQuestion]);

  const loadThreads = async () => {
    try {
      const res = await echoApi.getConversations();
      const list = Array.isArray(res?.conversations) ? res.conversations : [];
      setConversations(list);
      if (list.length > 0 && !activeConversationId && !initialQuestion) {
        selectThread(list[0].id);
      }
    } catch {
      // ignore initial error
    }
  };

  const selectThread = async (threadId: string) => {
    if (!threadId) return;
    setActiveConversationId(threadId);
    try {
      const res = await echoApi.getMessages(threadId);
      const list = Array.isArray(res?.messages) ? res.messages : [];
      setMessages(list);
    } catch {
      setMessages([]);
    }
  };

  const handleNewConversation = () => {
    setActiveConversationId(undefined);
    setMessages([]);
    setQuestion('');
    setAttachedFilename(null);
    setAttachedText(undefined);
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedFilename(file.name);
    const text = await file.text();
    setAttachedText(text.slice(0, 3000));
  };

  const toggleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setQuestion((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const speakResponse = (text?: string) => {
    if (
      !text ||
      !spokenReadbackEnabled ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 450));
    utterance.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const handleAsk = async (queryText?: string) => {
    const textToSend = (queryText ?? question).trim();
    if (!textToSend || sending) return;

    setSending(true);
    setError(null);
    if (!queryText) setQuestion('');

    try {
      const res = await echoApi.askEcho({
        conversationId: activeConversationId,
        question: textToSend,
        language,
        attachedText,
      });

      if (res?.conversation_id) {
        setActiveConversationId(res.conversation_id);
      }
      setMessages((prev) => {
        const current = Array.isArray(prev) ? prev : [];
        const next = [...current];
        if (res?.user_message) next.push(res.user_message);
        if (res?.assistant_message) next.push(res.assistant_message);
        return next;
      });
      setAttachedFilename(null);
      setAttachedText(undefined);
      loadThreads();
      speakResponse(res?.assistant_message?.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to ask ECHO.');
    } finally {
      setSending(false);
    }
  };

  const handleCopyAnswer = async (msg: AskEchoMessage) => {
    const verifiedList = Array.isArray(msg.verified_information)
      ? msg.verified_information.map((f) => `- ${f}`).join('\n')
      : '';
    const fullText = `${msg.content}\n\nVerified Information:\n${verifiedList}\n\nAI Interpretation:\n${msg.ai_interpretation}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFeedback = async (msgId: string, fb: 'UP' | 'DOWN') => {
    try {
      await echoApi.submitMessageFeedback(msgId, fb);
      setMessages((prev) =>
        (Array.isArray(prev) ? prev : []).map((m) => (m.id === msgId ? { ...m, feedback: fb } : m))
      );
    } catch {
      // ignore
    }
  };

  const buildFollowUpQuestions = (msg: AskEchoMessage): string[] => {
    const cits = Array.isArray(msg.citations) ? msg.citations : [];
    const firstDoc = cits[0]?.document_title;
    if (firstDoc) {
      return [
        `What root cause and verified solution are documented in ${firstDoc}?`,
        `Are there any contradicting or superseded records related to ${firstDoc}?`,
        'Which architectural decisions were recorded as a result of this incident?',
      ];
    }
    return [
      'What verified solutions exist in our post-mortem library?',
      'Are there any unresolved operational risks tracked in our workspace?',
    ];
  };

  const safeConversations = Array.isArray(conversations) ? conversations : [];
  const safeMessages = Array.isArray(messages) ? messages.filter(Boolean) : [];

  return (
    <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden min-w-0">
      {/* Left Conversation History Thread Column (Desktop) */}
      <div className="hidden md:flex w-64 shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] p-4 space-y-4">
        <button
          onClick={handleNewConversation}
          className="w-full lumen-btn lumen-btn-md lumen-btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>New Memory Inquiry</span>
        </button>

        <div className="text-xs font-mono text-[var(--text-secondary)]">
          CONVERSATION ARCHIVE
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {safeConversations.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] py-4">
              Ask a question to begin an organizational memory session.
            </p>
          ) : (
            safeConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => selectThread(conv.id)}
                className={`w-full p-2.5 rounded-xl text-left transition-colors space-y-1 ${activeConversationId === conv.id
                  ? 'bg-[var(--bg-surface)] border border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60'
                  }`}
              >
                <div className="text-xs font-medium truncate">{conv.title}</div>
                <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                  {(conv.language || 'en').toUpperCase()} · {(conv.updated_at || '').slice(0, 10)}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Conversational Canvas */}
      <div className="flex-1 flex flex-col bg-[var(--bg-primary)] overflow-hidden min-w-0">
        {/* Top Assistant Toolbar: Multilingual & Voice Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 sm:px-6 py-3 border-b border-[var(--border-color)] bg-[var(--bg-surface)] min-w-0">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-[var(--text-primary)] flex items-center gap-2 truncate">
              <Sparkles className="w-4 h-4 text-[var(--accent-ai)] shrink-0" />
              <span className="truncate">Ask ECHO — LUMENVERSE Conversational Intelligence</span>
            </h1>
            <p className="hidden sm:block text-xs text-[var(--text-secondary)]">
              Distinguishes Verified Source Information (Lumen Mint) from AI Synthesis (Nebula Violet)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
            {/* Mobile Thread Selector & New Thread Button (Visible on <768px where left archive column is hidden) */}
            {safeConversations.length > 0 && (
              <div className="md:hidden min-w-0 max-w-[140px]">
                <label htmlFor="ask-echo-mobile-thread-select" className="sr-only">
                  Select conversation thread
                </label>
                <select
                  id="ask-echo-mobile-thread-select"
                  value={activeConversationId || ''}
                  onChange={(e) => {
                    if (e.target.value) selectThread(e.target.value);
                  }}
                  className="w-full min-h-[34px] px-2 py-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] text-xs truncate"
                >
                  <option value="" disabled>
                    Threads ({safeConversations.length})
                  </option>
                  {safeConversations.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="button"
              onClick={handleNewConversation}
              className="md:hidden lumen-btn lumen-btn-sm lumen-btn-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>

            {/* Natural Language Intelligence Selector (English, Tamil, Hindi) */}
            <div
              role="group"
              aria-label="Response language selector"
              className="flex items-center gap-1 p-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--accent-primary)] ml-1.5 mr-1 shrink-0" />
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'ta', label: 'தமிழ்' },
                  { code: 'hi', label: 'हिन्दी' },
                ] as { code: SupportedLanguage; label: string }[]
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  aria-pressed={language === lang.code}
                  onClick={() => setLanguage(lang.code)}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${language === lang.code
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            {/* Spoken Readback Toggle */}
            <button
              type="button"
              aria-pressed={spokenReadbackEnabled}
              onClick={() => setSpokenReadbackEnabled((prev) => !prev)}
              className={`min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${spokenReadbackEnabled
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                : 'border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                }`}
              title="Toggle spoken audio answers"
              aria-label="Toggle voice readback"
            >
              {spokenReadbackEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Voice Readback</span>
            </button>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {safeMessages.length === 0 ? (
            <div className="max-w-2xl mx-auto my-6 space-y-6">
              <div className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-3">
                <div className="text-xs font-mono text-[var(--accent-primary)]">
                  ASK ECHO CONVERSATIONAL MEMORY STUDIO
                </div>
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  Query Your Organization's Living Memory
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Ask in English, Tamil, or Hindi. ECHO retrieves authorized organization records, verifies citation availability, flags contradicted records, and never fabricates citations.
                </p>
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Suggested Organizational Inquiries:
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {EXAMPLE_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        onClick={() => handleAsk(q)}
                        className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-left text-xs text-[var(--text-primary)] transition-colors flex items-center justify-between"
                      >
                        <span>{q}</span>
                        <Send className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            safeMessages.map((msg) => {
              const verifiedInfo = Array.isArray(msg.verified_information)
                ? msg.verified_information
                : [];
              const citations = Array.isArray(msg.citations) ? msg.citations : [];
              const contradictions = Array.isArray(
                msg.quality_validation?.contradictions_detected
              )
                ? msg.quality_validation.contradictions_detected
                : [];
              const followUps = msg.role === 'assistant' ? buildFollowUpQuestions(msg) : [];

              return (
                <div
                  key={msg.id}
                  className={`max-w-3xl ${msg.role === 'user' ? 'ml-auto' : 'mr-auto'
                    } space-y-3`}
                >
                  {msg.role === 'user' ? (
                    <div className="p-4 rounded-2xl border border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-medium">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-5">
                      {/* Primary Response Header + Copy Action */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                          <span className="text-[var(--accent-primary)]">
                            ECHO EVIDENCE SYNTHESIS ({(msg.language || 'en').toUpperCase()})
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-[var(--accent-ai)] tabular-nums">
                              {Math.round(
                                (msg.quality_validation?.retrieval_confidence || 0.9) * 100
                              )}
                              % RELEVANCE
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyAnswer(msg)}
                              className="px-2.5 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors"
                              title="Copy evidence-backed answer to clipboard"
                            >
                              {copiedMsgId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-[var(--accent-primary)]" />
                                  <span className="text-[var(--accent-primary)]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy Answer</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                          {msg.content}
                        </p>
                      </div>

                      {/* Epistemic Split: Verified Information (Lumen Mint) vs AI Interpretation (Nebula Violet) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--border-color)] text-xs">
                        <div className="p-4 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-elevated)] space-y-2">
                          <div className="font-mono font-bold text-[var(--accent-primary)] flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>1. VERIFIED SOURCE INFORMATION</span>
                          </div>
                          {verifiedInfo.length > 0 ? (
                            <ul className="space-y-1.5 text-[var(--text-primary)]">
                              {verifiedInfo.map((fact, idx) => (
                                <li key={idx} className="leading-relaxed">
                                  • {fact}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-[var(--text-secondary)]">
                              No verified factual records matched this query.
                            </p>
                          )}
                        </div>

                        <div className="p-4 rounded-xl border border-[var(--accent-ai)]/40 bg-[var(--bg-elevated)] space-y-2">
                          <div className="font-mono font-bold text-[var(--accent-ai)] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>2. AI-GENERATED INTERPRETATION</span>
                          </div>
                          <p className="text-[var(--text-primary)] leading-relaxed">
                            {msg.ai_interpretation}
                          </p>
                        </div>
                      </div>

                      {msg.insufficient_evidence && (
                        <div className="p-3.5 rounded-xl border border-[var(--accent-warning)] bg-[var(--bg-elevated)] text-xs space-y-1">
                          <div className="font-mono font-bold text-[var(--accent-warning)] flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>3. EVIDENCE LIMITATIONS & UNRESOLVED GAPS</span>
                          </div>
                          <p className="text-[var(--text-primary)] leading-relaxed">
                            {msg.insufficient_evidence}
                          </p>
                        </div>
                      )}

                      {/* Quality Validation Report */}
                      {msg.quality_validation && (
                        <div className="pt-2 border-t border-[var(--border-color)] flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)] font-mono">
                          <span className="flex items-center gap-1 text-[var(--accent-primary)]">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Citations Verified:{' '}
                            {msg.quality_validation.citations_valid ? 'YES' : 'NO'}
                          </span>
                          <span>·</span>
                          <span>
                            Evidence Available:{' '}
                            {msg.quality_validation.evidence_available ? 'YES' : 'NO'}
                          </span>
                          {contradictions.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--accent-warning)]">
                                {contradictions.length} Contradiction(s) Flagged
                              </span>
                            </>
                          )}
                        </div>
                      )}

                      {/* Source Citations Bar & Related Knowledge */}
                      {citations.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-[var(--border-color)] min-w-0">
                          <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                            SOURCE CITATIONS & RELATED KNOWLEDGE (CLICK FOR SOURCE PREVIEW)
                          </div>
                          <div className="flex flex-wrap gap-2 min-w-0">
                            {citations.map((cit, i) => (
                              <button
                                key={i}
                                onClick={() =>
                                  onInspect({
                                    type: 'CITATION',
                                    title: cit.document_title,
                                    subtitle: `${cit.source_location} · ${cit.relevant_date}`,
                                    documentId: cit.document_id,
                                    citation: cit,
                                  })
                                }
                                className="px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] flex items-center gap-1.5 transition-colors max-w-full min-w-0"
                              >
                                <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                                <span className="truncate max-w-[150px] sm:max-w-[240px]">
                                  [{i + 1}] {cit.document_title}
                                </span>
                                <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                                  ({cit.source_location})
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Suggested Follow-Up Questions */}
                      {followUps.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-[var(--border-color)]">
                          <div className="text-[11px] font-mono text-[var(--accent-ai)]">
                            SUGGESTED FOLLOW-UP INQUIRIES
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {followUps.map((fq) => (
                              <button
                                key={fq}
                                type="button"
                                onClick={() => handleAsk(fq)}
                                className="px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent-ai)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors text-left break-words max-w-full"
                              >
                                {fq}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Feedback Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-[var(--text-secondary)]">
                        <span>Rate answer accuracy & citation quality:</span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleFeedback(msg.id, 'UP')}
                            aria-label="Rate answer helpful"
                            className={`min-h-[34px] min-w-[34px] p-1.5 rounded-lg border flex items-center justify-center ${msg.feedback === 'UP'
                              ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-color)]'
                              }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleFeedback(msg.id, 'DOWN')}
                            aria-label="Rate answer not helpful"
                            className={`min-h-[34px] min-w-[34px] p-1.5 rounded-lg border flex items-center justify-center ${msg.feedback === 'DOWN'
                              ? 'border-[var(--accent-warning)] text-[var(--accent-warning)]'
                              : 'border-[var(--border-color)]'
                              }`}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Input Composer */}
        <div className="p-3 sm:p-4 border-t border-[var(--border-color)] bg-[var(--bg-surface)] space-y-2 min-w-0">
          {attachedFilename && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
              <span className="font-mono text-[var(--accent-primary)] truncate pr-2">
                Attached Context: {attachedFilename}
              </span>
              <button
                onClick={() => {
                  setAttachedFilename(null);
                  setAttachedText(undefined);
                }}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
              >
                Remove
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="text-xs text-[var(--accent-warning)]">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex items-center gap-1.5 sm:gap-2 min-w-0"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.md,.json,.log"
              onChange={handleFileAttach}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] min-w-[40px] p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0"
              title="Attach text/log file for context-aware retrieval"
              aria-label="Attach text or log file"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            {voiceSupported && (
              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-label="Dictate question using voice input"
                className={`min-h-[40px] min-w-[40px] p-2.5 rounded-xl border flex items-center justify-center shrink-0 ${isListening
                  ? 'border-[var(--accent-warning)] bg-[var(--bg-elevated)] text-[var(--accent-warning)]'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                title="Voice question dictation (Speech-to-Text)"
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}

            <label htmlFor="ask-echo-composer-input" className="sr-only">
              Ask ECHO about historical problems, solutions, decisions, or documents
            </label>
            <input
              id="ask-echo-composer-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask ECHO about historical problems, solutions, decisions, or documents..."
              className="flex-1 min-w-0 px-3 sm:px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] text-xs sm:text-sm focus:border-[var(--accent-primary)] outline-none"
            />

            <button
              type="submit"
              disabled={sending}
              className="lumen-btn lumen-btn-md lumen-btn-primary"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span className="hidden min-[360px]:inline">
                {sending ? 'Synthesizing...' : 'Ask ECHO'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
