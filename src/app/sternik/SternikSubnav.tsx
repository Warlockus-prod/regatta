'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { ExplLangToggle } from './prefs';

// The same tabs as the radio course (RadioSubnav): same shape, same words for the
// same thing (audit 2026-11-28, finding 18). The question bank is "Exam questions",
// not "Trainer": in the app a trainer is a boat you sail.
export default function SternikSubnav() {
  const pathname = usePathname();
  const { tl } = useI18n();
  const activeRef = useRef<HTMLAnchorElement | null>(null);

  const tabs = [
    { href: '/sternik', label: tl({ ru: 'Курс', en: 'Course', pl: 'Kurs', es: 'Curso', fr: 'Cours', de: 'Kurs', it: 'Corso' }) },
    { href: '/sternik/teoria', label: tl({ ru: 'Теория', en: 'Theory', pl: 'Teoria', es: 'Teoría', fr: 'Théorie', de: 'Theorie', it: 'Teoria' }) },
    { href: '/sternik/test', label: tl({ ru: 'Вопросы', en: 'Questions', pl: 'Pytania', es: 'Preguntas', fr: 'Questions', de: 'Fragen', it: 'Domande' }) },
    { href: '/sternik/egzamin', label: tl({ ru: 'Экзамен', en: 'Exam', pl: 'Egzamin', es: 'Examen', fr: 'Examen', de: 'Prüfung', it: 'Esame' }) },
    { href: '/sternik/ustny', label: tl({ ru: 'Устно', en: 'Out loud', pl: 'Ustnie', es: 'En voz alta', fr: 'À voix haute', de: 'Mündlich', it: 'A voce' }) },
  ];

  // The tabs wrap on a phone: a row that scrolled off the right edge hid the exam.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [pathname]);

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <nav className="flex w-full min-w-0 flex-wrap gap-1.5 sm:w-auto sm:flex-1" aria-label="Sternik">
        {tabs.map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              ref={active ? activeRef : undefined}
              aria-current={active ? 'page' : undefined}
              className="flex min-h-[44px] min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-xl px-2 text-sm font-semibold sm:flex-none sm:px-4"
              style={
                active
                  ? { background: 'var(--accent-cyan)', color: 'var(--accent-ink)' }
                  : {
                      background: 'var(--bg-card)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }
              }
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      <div className="ml-auto">
        <ExplLangToggle />
      </div>
    </div>
  );
}
