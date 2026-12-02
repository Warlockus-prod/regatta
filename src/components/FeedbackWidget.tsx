'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { feedbackHiddenOn } from '@/lib/feedback-routes';
import { tuckStyle, useTuckOnScroll } from '@/lib/use-tuck-on-scroll';

type Tab = 'ai' | 'feedback';
type Kind = 'feedback' | 'bug';
type Category = 'useful' | 'unclear' | 'idea' | 'other';

interface Props {
  /** Hide on specific routes (e.g. fullscreen game) if needed */
  hideOn?: readonly string[];
}

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export default function FeedbackWidget({ hideOn = [] }: Props) {
  const { tp, lang } = useI18n();
  // usePathname() gives us reactive pathname that updates on every
  // client-side navigation. Previously we read window.location once on
  // mount, which meant hideOn and `path` froze at the first route.
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('ai');
  const shouldHide = feedbackHiddenOn(pathname, hideOn);

  // The iOS app embeds content via WebView with ?embed=1. The floating widget
  // must not render there - it overlaps the embedded controls (e.g. the radio
  // simulator's 16/C and PTT). Matches the Navigation embed contract.
  const [embed, setEmbed] = useState(false);
  useEffect(() => {
    setEmbed(new URLSearchParams(window.location.search).get('embed') === '1');
  }, []);

  // At phone width the button steps aside while the reader scrolls down and comes back on the
  // way up (audit 2026-11-28, finding 22: it covered row arrows, diagram numbers and text).
  const tucked = useTuckOnScroll();

  // Feedback tab state
  const [kind, setKind] = useState<Kind>('feedback');
  const [category, setCategory] = useState<Category>('useful');
  const [message, setMessage] = useState('');
  const [expected, setExpected] = useState('');
  const [actual, setActual] = useState('');
  const [contact, setContact] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The actual current pathname (updated per-navigation), used when posting
  // feedback so we know which route the user was on.
  const path = pathname;

  // AI chat state
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const sendingRef = useRef(sending);
  sendingRef.current = sending;

  // Reset chat scroll on new message
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chat, chatLoading]);

  // Dialog behavior: move focus into the modal on open, close on Escape, and
  // restore focus to whatever was focused before (the trigger) on close.
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sendingRef.current) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open]);

  const categories: { id: Category; labelRu: string; labelEn: string; labelPl: string; labelEs: string; labelFr: string; labelDe: string; labelIt: string; emoji: string }[] = [
    { id: 'useful', labelRu: 'Полезно', labelEn: 'Useful', labelPl: 'Przydatne', labelEs: 'Útil', labelFr: 'Utile', labelDe: 'Nützlich', labelIt: 'Utile', emoji: '👍' },
    { id: 'unclear', labelRu: 'Непонятно', labelEn: 'Unclear', labelPl: 'Niejasne', labelEs: 'Confuso', labelFr: 'Pas clair', labelDe: 'Unklar', labelIt: 'Poco chiaro', emoji: '❓' },
    { id: 'idea', labelRu: 'Идея', labelEn: 'Idea', labelPl: 'Pomysł', labelEs: 'Idea', labelFr: 'Idée', labelDe: 'Idee', labelIt: 'Idea', emoji: '💡' },
    { id: 'other', labelRu: 'Другое', labelEn: 'Other', labelPl: 'Inne', labelEs: 'Otro', labelFr: 'Autre', labelDe: 'Sonstiges', labelIt: 'Altro', emoji: '✏️' },
  ];

  const submitFeedback = useCallback(async () => {
    if (!message.trim()) {
      setError(tp('Напиши пару слов, что улучшить', 'Write a few words on what to improve', 'Napisz w kilku słowach, co poprawić',
        { es: 'Escribe en pocas palabras qué mejorar', fr: 'Écris en quelques mots ce qu\'il faut améliorer', de: 'Schreib in ein paar Worten, was besser werden soll', it: 'Scrivi in due parole cosa migliorare' }));
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          category: kind === 'feedback' ? category : undefined,
          message,
          expected: kind === 'bug' ? expected : undefined,
          actual: kind === 'bug' ? actual : undefined,
          contact,
          path,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          language: lang,
          ua: navigator.userAgent,
          ts: Date.now(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || tp('Не удалось отправить', 'Failed to send', 'Nie udało się wysłać',
          { es: 'No se pudo enviar', fr: 'Échec de l\'envoi', de: 'Senden fehlgeschlagen', it: 'Invio non riuscito' }));
      }
      setSent(true);
      setMessage('');
      setExpected('');
      setActual('');
      setContact('');
      setTimeout(() => {
        setOpen(false);
        setSent(false);
      }, 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : tp('Ошибка сети', 'Network error', 'Błąd sieci',
        { es: 'Error de red', fr: 'Erreur réseau', de: 'Netzwerkfehler', it: 'Errore di rete' }));
    } finally {
      setSending(false);
    }
  }, [kind, category, message, expected, actual, contact, path, lang, tp]);

  const sendChat = useCallback(async () => {
    const input = chatInput.trim();
    if (!input || chatLoading) return;
    const userMsg: ChatMsg = { role: 'user', content: input };
    const nextChat = [...chat, userMsg];
    setChat(nextChat);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);
    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextChat, lang }),
      });
      const data = await res.json();
      if (data.error && !data.reply) {
        throw new Error(data.error);
      }
      setChat([...nextChat, { role: 'assistant', content: data.reply || '' }]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : tp('Ошибка сети', 'Network error', 'Błąd sieci',
        { es: 'Error de red', fr: 'Erreur réseau', de: 'Netzwerkfehler', it: 'Errore di rete' }));
    } finally {
      setChatLoading(false);
    }
  }, [chatInput, chat, chatLoading, lang, tp]);

  if (shouldHide || embed) return null;

  return (
    <>
      {/* Room under the page's last lines for the button on a phone. */}
      <div aria-hidden="true" className="h-20 sm:hidden" />
      {/* Floating trigger */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          tabIndex={tucked ? -1 : undefined}
          aria-label={tp('Открыть ассистента', 'Open assistant', 'Otwórz asystenta',
            { es: 'Abrir asistente', fr: 'Ouvrir l\'assistant', de: 'Assistent öffnen', it: 'Apri assistente' })}
          className="fixed bottom-4 right-4 z-40 w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition hover:scale-105 active:scale-95"
          style={{
            background: 'var(--bg-secondary)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'none',
            bottom: 'calc(var(--bootcamp-footer-h, 0px) + 16px)',
            ...tuckStyle(tucked),
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </button>
      )}

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(5, 12, 24, 0.75)', backdropFilter: 'blur(6px)' }}
          onClick={() => !sending && setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={tp('Ассистент и обратная связь', 'Assistant and feedback', 'Asystent i opinie',
            { es: 'Asistente y comentarios', fr: 'Assistant et retours', de: 'Assistent und Feedback', it: 'Assistente e feedback' })}
        >
          <div
            className="card w-full max-w-[100vw] sm:max-w-md p-5 sm:p-6 rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-hidden flex flex-col min-w-0"
            onClick={(e) => e.stopPropagation()}
            style={{ border: '1px solid rgba(0, 212, 255, 0.3)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h2 className="text-lg font-semibold">
                {tab === 'ai'
                  ? tp('AI-ассистент', 'AI assistant', 'Asystent AI',
                      { es: 'Asistente IA', fr: 'Assistant IA', de: 'KI-Assistent', it: 'Assistente IA' })
                  : sent
                    ? tp('Спасибо! ✨', 'Thanks! ✨', 'Dziękuję! ✨',
                        { es: '¡Gracias! ✨', fr: 'Merci ! ✨', de: 'Danke! ✨', it: 'Grazie! ✨' })
                    : kind === 'feedback'
                      ? tp('Отзыв', 'Feedback', 'Opinia',
                          { es: 'Comentario', fr: 'Avis', de: 'Feedback', it: 'Commento' })
                      : tp('Сообщить о проблеме', 'Report a problem', 'Zgłoś problem',
                          { es: 'Informar de un problema', fr: 'Signaler un problème', de: 'Problem melden', it: 'Segnala un problema' })}
              </h2>
              <button
                ref={closeBtnRef}
                onClick={() => setOpen(false)}
                disabled={sending}
                aria-label={tp('Закрыть', 'Close', 'Zamknij',
                  { es: 'Cerrar', fr: 'Fermer', de: 'Schließen', it: 'Chiudi' })}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] w-8 h-8 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 gap-1 mb-4 shrink-0 rounded-lg p-1"
                 style={{ background: 'rgba(139, 167, 184, 0.08)' }}>
              <button
                onClick={() => setTab('ai')}
                className="py-2 rounded-md text-sm font-medium transition"
                style={{
                  background: tab === 'ai' ? 'rgba(0, 212, 255, 0.2)' : 'transparent',
                  color: tab === 'ai' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                }}
              >
                🧭 {tp('Спросить AI', 'Ask AI', 'Zapytaj AI',
                  { es: 'Preguntar a la IA', fr: 'Demander à l\'IA', de: 'KI fragen', it: 'Chiedi all\'IA' })}
              </button>
              <button
                onClick={() => setTab('feedback')}
                className="py-2 rounded-md text-sm font-medium transition"
                style={{
                  background: tab === 'feedback' ? 'rgba(0, 212, 255, 0.2)' : 'transparent',
                  color: tab === 'feedback' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                }}
              >
                💬 {tp('Отзыв', 'Feedback', 'Opinia',
                  { es: 'Comentario', fr: 'Avis', de: 'Feedback', it: 'Commento' })}
              </button>
            </div>

            {/* === AI TAB === */}
            {tab === 'ai' && (
              <div className="flex flex-col flex-1 min-h-0">
                <div
                  ref={chatScrollRef}
                  className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[220px] max-h-[52vh]"
                >
                  {chat.length === 0 && (
                    <div className="text-sm text-[var(--text-muted)] leading-relaxed p-3 rounded-lg" style={{ background: 'rgba(0, 212, 255, 0.05)' }}>
                      {tp(
                        'Привет! Спроси что-нибудь про яхтинг: курсы к ветру, правила, трим парусов, как лавировать. Сначала направлю по разделам сайта - если там нет, отвечу сам.',
                        "Hi! Ask anything about sailing: points of sail, rules, sail trim, tacking. I'll point you to a section of the site first - if it's not there, I'll answer myself.",
                        "Cześć! Zapytaj o cokolwiek z żeglarstwa: kursy względem wiatru, przepisy, trym żagli, halsowanie. Najpierw wskażę dział strony, a jeśli tam tego nie ma, odpowiem sam.",
                        {
                          es: '¡Hola! Pregunta lo que quieras sobre vela: rumbos, reglas, trimado de velas, cómo dar bordos. Primero te indicaré una sección del sitio; si no está ahí, te respondo yo.',
                          fr: 'Salut ! Pose toutes tes questions sur la voile : allures, règles, réglage des voiles, louvoyage. Je t\'oriente d\'abord vers une rubrique du site ; si ce n\'est pas là, je réponds moi-même.',
                          de: 'Hallo! Frag alles rund ums Segeln: Kurse zum Wind, Regeln, Segeltrimm, Kreuzen. Zuerst verweise ich dich auf einen Bereich der Seite - steht es dort nicht, antworte ich selbst.',
                          it: 'Ciao! Chiedi qualsiasi cosa sulla vela: andature, regole, regolazione delle vele, come bordeggiare. Prima ti indirizzo a una sezione del sito; se non c\'è, rispondo io.',
                        }
                      )}
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                        {([
                          tp('Как начать лавировку?', 'How do I start beating upwind?', 'Jak zacząć halsowanie?',
                            { es: '¿Cómo empiezo a dar bordos?', fr: 'Comment commencer à louvoyer ?', de: 'Wie fange ich mit dem Kreuzen an?', it: 'Come si inizia a bordeggiare?' }),
                          tp('Что такое фордевинд?', 'What is a dead run?', 'Co to jest fordewind?',
                            { es: '¿Qué es el rumbo de popa?', fr: 'Qu\'est-ce que le vent arrière ?', de: 'Was ist ein Vorwindkurs?', it: 'Cos\'è l\'andatura di poppa?' }),
                          tp('Что такое вымпельный ветер?', 'What is apparent wind?', 'Co to jest wiatr pozorny?',
                            { es: '¿Qué es el viento aparente?', fr: 'Qu\'est-ce que le vent apparent ?', de: 'Was ist der scheinbare Wind?', it: 'Cos\'è il vento apparente?' }),
                        ]).map((q) => (
                          <button
                            key={q}
                            onClick={() => setChatInput(q)}
                            className="px-2 py-1 rounded-full border border-[rgba(0,212,255,0.25)] text-[var(--accent-cyan)] hover:bg-[rgba(0,212,255,0.08)] transition"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {chat.map((m, i) => (
                    <ChatBubble key={i} role={m.role} content={m.content} />
                  ))}

                  {chatLoading && (
                    <div className="text-sm text-[var(--text-muted)] flex items-center gap-2 px-2">
                      <span className="inline-block w-2 h-2 rounded-full pulse-gentle" style={{ background: 'var(--accent-cyan)' }} />
                      {tp('Думаю...', 'Thinking...', 'Myślę...',
                        { es: 'Pensando...', fr: 'Réflexion...', de: 'Denke nach...', it: 'Sto pensando...' })}
                    </div>
                  )}

                  {chatError && (
                    <div className="text-xs px-3 py-2 rounded" style={{ background: 'rgba(255, 68, 68, 0.1)', color: 'var(--danger)' }}>
                      {chatError}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => { e.preventDefault(); sendChat(); }}
                  className="mt-3 flex gap-2 shrink-0 w-full min-w-0"
                >
                  {/*
                    `min-w-0` is critical here: a default `<input>` has an
                    intrinsic content size driven by its `size` attribute
                    (default 20em). On a flex parent, that intrinsic size
                    refuses to shrink unless we override `min-width`. Without
                    this, on a 320px viewport the input + button overflow the
                    modal and force a horizontal scroll. Same pattern applied
                    to the textareas + email input below for consistency.
                  */}
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={tp('Спроси про яхтинг...', 'Ask about sailing...', 'Zapytaj o żeglarstwo...',
                      { es: 'Pregunta sobre vela...', fr: 'Pose une question sur la voile...', de: 'Frag zum Segeln...', it: 'Fai una domanda sulla vela...' })}
                    disabled={chatLoading}
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg text-sm"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid rgba(0, 212, 255, 0.15)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="px-4 py-2 rounded-lg font-semibold text-sm disabled:opacity-40"
                    style={{
                      background: 'linear-gradient(135deg, var(--accent-cyan), #0099cc)',
                      color: '#0a1628',
                    }}
                  >
                    →
                  </button>
                </form>
                <div className="text-[10px] text-[var(--text-muted)] mt-2 text-center">
                  {tp('Только темы яхтинга. Отвечает модель OpenAI.', 'Sailing topics only. Answers come from an OpenAI model.', 'Tylko tematy żeglarskie. Odpowiada model OpenAI.',
                    { es: 'Solo temas de vela. Responde un modelo de OpenAI.', fr: "Sujets de voile uniquement. Les réponses viennent d'un modèle OpenAI.", de: 'Nur Segelthemen. Die Antworten kommen von einem OpenAI-Modell.', it: 'Solo temi di vela. Risponde un modello OpenAI.' })}
                </div>
              </div>
            )}

            {/* === FEEDBACK TAB === */}
            {tab === 'feedback' && (
              <div className="flex-1 overflow-y-auto">
                {sent ? (
                  <p className="text-sm text-[var(--text-secondary)]">
                    {tp('Получил, буду разбирать. Если указал контакт - отвечу.',
                        "Got it. I'll go through this. If you left a contact, I'll reply.",
                        'Otrzymałem, przejrzę to. Jeśli zostawiłeś kontakt, odpowiem.',
                        {
                          es: 'Recibido, lo revisaré. Si dejaste un contacto, te responderé.',
                          fr: 'Bien reçu, je vais regarder. Si tu as laissé un contact, je te répondrai.',
                          de: 'Angekommen, ich schaue es mir an. Wenn du einen Kontakt hinterlassen hast, antworte ich.',
                          it: 'Ricevuto, lo esaminerò. Se hai lasciato un contatto, ti risponderò.',
                        })}
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      <button
                        onClick={() => setKind('feedback')}
                        className={`py-2.5 rounded-lg text-sm font-medium transition ${kind === 'feedback' ? '' : 'opacity-60 hover:opacity-90'}`}
                        style={{
                          background: kind === 'feedback' ? 'rgba(0, 212, 255, 0.15)' : 'rgba(139, 167, 184, 0.08)',
                          border: `1px solid ${kind === 'feedback' ? 'rgba(0, 212, 255, 0.4)' : 'rgba(139, 167, 184, 0.2)'}`,
                          color: kind === 'feedback' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                        }}
                      >
                        💬 {tp('Отзыв', 'Feedback', 'Opinia',
                  { es: 'Comentario', fr: 'Avis', de: 'Feedback', it: 'Commento' })}
                      </button>
                      <button
                        onClick={() => setKind('bug')}
                        className={`py-2.5 rounded-lg text-sm font-medium transition ${kind === 'bug' ? '' : 'opacity-60 hover:opacity-90'}`}
                        style={{
                          background: kind === 'bug' ? 'rgba(255, 68, 68, 0.15)' : 'rgba(139, 167, 184, 0.08)',
                          border: `1px solid ${kind === 'bug' ? 'rgba(255, 68, 68, 0.4)' : 'rgba(139, 167, 184, 0.2)'}`,
                          color: kind === 'bug' ? 'var(--danger)' : 'var(--text-secondary)',
                        }}
                      >
                        🐛 {tp('Проблема', 'Bug', 'Błąd',
                  { es: 'Problema', fr: 'Bug', de: 'Fehler', it: 'Problema' })}
                      </button>
                    </div>

                    {kind === 'feedback' && (
                      <div className="mb-4">
                        <div className="text-xs font-medium tracking-wider text-[var(--text-muted)] mb-2">
                          {tp('КАТЕГОРИЯ', 'CATEGORY', 'KATEGORIA',
                            { es: 'CATEGORÍA', fr: 'CATÉGORIE', de: 'KATEGORIE', it: 'CATEGORIA' })}
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {categories.map((c) => (
                            <button
                              key={c.id}
                              onClick={() => setCategory(c.id)}
                              className="py-2 px-1 rounded-lg text-[11px] font-medium transition"
                              style={{
                                background: category === c.id ? 'rgba(0, 212, 255, 0.15)' : 'rgba(139, 167, 184, 0.05)',
                                border: `1px solid ${category === c.id ? 'rgba(0, 212, 255, 0.4)' : 'rgba(139, 167, 184, 0.15)'}`,
                                color: category === c.id ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                              }}
                            >
                              <div className="text-base">{c.emoji}</div>
                              <div>{tp(c.labelRu, c.labelEn, c.labelPl,
                                { es: c.labelEs, fr: c.labelFr, de: c.labelDe, it: c.labelIt })}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-3 mb-4">
                      {kind === 'bug' && (
                        <>
                          <textarea
                            placeholder={tp('Что ожидал увидеть?', 'What did you expect?', 'Czego się spodziewałeś?',
                              { es: '¿Qué esperabas ver?', fr: 'À quoi t\'attendais-tu ?', de: 'Was hast du erwartet?', it: 'Cosa ti aspettavi?' })}
                            value={expected}
                            onChange={(e) => setExpected(e.target.value)}
                            rows={2}
                            className="w-full px-3 py-2 rounded-lg text-sm resize-none"
                            style={{
                              background: 'var(--bg-secondary)',
                              border: '1px solid rgba(0, 212, 255, 0.15)',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <textarea
                            placeholder={tp('Что произошло на самом деле?', 'What actually happened?', 'Co się właściwie stało?',
                              { es: '¿Qué pasó en realidad?', fr: 'Que s\'est-il vraiment passé ?', de: 'Was ist tatsächlich passiert?', it: 'Cos\'è successo davvero?' })}
                            value={actual}
                            onChange={(e) => setActual(e.target.value)}
                            rows={2}
                            className="w-full px-3 py-2 rounded-lg text-sm resize-none"
                            style={{
                              background: 'var(--bg-secondary)',
                              border: '1px solid rgba(0, 212, 255, 0.15)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </>
                      )}

                      <textarea
                        placeholder={
                          kind === 'feedback'
                            ? tp('Расскажи подробнее (необязательно)', 'Tell me more (optional)', 'Opowiedz więcej (opcjonalnie)',
                                { es: 'Cuéntame más (opcional)', fr: 'Dis-m\'en plus (facultatif)', de: 'Erzähl mehr (optional)', it: 'Raccontami di più (facoltativo)' })
                            : tp('Дополнительные детали (шаги воспроизведения)', 'More details (steps to reproduce)', 'Więcej szczegółów (jak odtworzyć błąd)',
                                { es: 'Más detalles (pasos para reproducirlo)', fr: 'Plus de détails (étapes pour reproduire)', de: 'Weitere Details (Schritte zum Nachstellen)', it: 'Altri dettagli (passi per riprodurre)' })
                        }
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={kind === 'feedback' ? 3 : 2}
                        className="w-full px-3 py-2 rounded-lg text-sm resize-none"
                        style={{
                          background: 'var(--bg-secondary)',
                          border: '1px solid rgba(0, 212, 255, 0.15)',
                          color: 'var(--text-primary)',
                        }}
                      />

                      <input
                        type="text"
                        placeholder={tp(
                          'Email или @telegram (необязательно - ответим)',
                          'Email or @telegram (optional - we\'ll reply)',
                          'Email lub @telegram (opcjonalnie - odpowiemy)',
                          {
                            es: 'Email o @telegram (opcional - te respondemos)',
                            fr: 'Email ou @telegram (facultatif - on te répond)',
                            de: 'E-Mail oder @telegram (optional - wir antworten)',
                            it: 'Email o @telegram (facoltativo - ti rispondiamo)',
                          },
                        )}
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg text-sm"
                        style={{
                          background: 'var(--bg-secondary)',
                          border: '1px solid rgba(0, 212, 255, 0.15)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    <div className="text-[11px] text-[var(--text-muted)] mb-3 leading-relaxed">
                      {tp(
                        'Автоматически приложим: страницу, размер экрана, браузер, язык, время.',
                        'We\'ll auto-attach: page, viewport, browser, language, time.',
                        'Automatycznie dołączymy: stronę, rozmiar ekranu, przeglądarkę, język, czas.',
                        {
                          es: 'Adjuntaremos automáticamente: página, tamaño de pantalla, navegador, idioma, hora.',
                          fr: 'Nous joindrons automatiquement : page, taille d\'écran, navigateur, langue, heure.',
                          de: 'Wir hängen automatisch an: Seite, Bildschirmgröße, Browser, Sprache, Uhrzeit.',
                          it: 'Allegheremo automaticamente: pagina, dimensione schermo, browser, lingua, ora.',
                        },
                      )}
                    </div>

                    {error && (
                      <div className="text-xs mb-3 px-3 py-2 rounded" style={{ background: 'rgba(255, 68, 68, 0.1)', color: 'var(--danger)' }}>
                        {error}
                      </div>
                    )}

                    <button
                      onClick={submitFeedback}
                      disabled={sending}
                      className="w-full py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-50"
                      style={{
                        background: kind === 'feedback' ? 'linear-gradient(135deg, var(--accent-cyan), #0099cc)' : 'linear-gradient(135deg, #ff6666, #cc3333)',
                        color: '#0a1628',
                      }}
                    >
                      {sending
                        ? tp('Отправляю...', 'Sending...', 'Wysyłam...',
                            { es: 'Enviando...', fr: 'Envoi...', de: 'Wird gesendet...', it: 'Invio...' })
                        : kind === 'feedback'
                          ? tp('Отправить отзыв', 'Send feedback', 'Wyślij opinię',
                              { es: 'Enviar comentario', fr: 'Envoyer mon avis', de: 'Feedback senden', it: 'Invia commento' })
                          : tp('Отправить репорт', 'Send report', 'Wyślij zgłoszenie',
                              { es: 'Enviar informe', fr: 'Envoyer le rapport', de: 'Bericht senden', it: 'Invia segnalazione' })}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ============================================================================
// Render assistant message with clickable site links (e.g. /simulator)
// ============================================================================

function ChatBubble({ role, content }: { role: 'user' | 'assistant'; content: string }) {
  return (
    <div className={`flex ${role === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div
        className="max-w-[88%] px-3 py-2 rounded-lg text-sm leading-relaxed whitespace-pre-wrap break-words"
        style={{
          background: role === 'user' ? 'rgba(0, 212, 255, 0.15)' : 'rgba(139, 167, 184, 0.08)',
          color: 'var(--text-primary)',
          border: role === 'user' ? '1px solid rgba(0, 212, 255, 0.25)' : '1px solid rgba(139, 167, 184, 0.15)',
        }}
      >
        {role === 'assistant' ? linkifySitePaths(content) : content}
      </div>
    </div>
  );
}

/** Convert /foo, /simulator etc into clickable links. */
function linkifySitePaths(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  // Match bare paths starting with / followed by alphanum/-, 2-20 chars
  const regex = /(\s|^|\()(\/[a-z][a-z0-9-]{1,19})(?=[\s.,;:)\]]|$)/g;
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = regex.exec(text)) !== null) {
    const [, prefix, pathStr] = m;
    const start = m.index + prefix.length;
    if (start > lastIndex) parts.push(text.slice(lastIndex, start));
    parts.push(
      <a
        key={key++}
        href={pathStr}
        className="text-[var(--accent-cyan)] underline hover:no-underline font-medium"
      >
        {pathStr}
      </a>
    );
    lastIndex = start + pathStr.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return <>{parts}</>;
}
