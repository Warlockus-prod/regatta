'use client';

import { useState, useSyncExternalStore } from 'react';
import { isAppShell } from '@/lib/theme';
import dynamic from 'next/dynamic';
import { legacyPick } from '@/lib/languages';
import { anatomyParts } from '@/data/anatomy';
import { useI18n } from '@/lib/i18n';
import ContentFooterNav from '@/components/ContentFooterNavLoader';
import AnatomyPosters from '@/components/AnatomyPosters';
import { PartVisuals } from '@/components/anatomy/PartVisuals';
import { UI_TERMS } from '@/lib/product/ui-terms';

// Shared Blender yacht with accessible part selection and five camera views.

const YachtViewer3D = dynamic(() => import('@/components/YachtViewer3D'), {
  ssr: false,
  loading: () => (
    // The place of the model, in the page's colours; the viewer names what it is loading.
    <div className="w-full rounded-lg" style={{ height: 'clamp(360px, 58svh, 620px)', background: 'linear-gradient(180deg, var(--bg-secondary), var(--bg-card))' }} />
  ),
});

const noSubscribe = () => () => {};

export default function AnatomyPage() {
  const { lang, tp, tl } = useI18n();
  const [activeId, setActiveId] = useState<string | null>('mast');
  // Package 32: the app's header already says "Yacht anatomy"; the badge repeated it right under.
  const inApp = useSyncExternalStore(noSubscribe, isAppShell, () => false);

  const active = anatomyParts.find((p) => p.id === activeId) ?? null;

  return (
    <div className="page-enter max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="mb-6">
        {!inApp && <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-3 text-xs font-medium"
             style={{ background: 'rgba(68, 255, 136, 0.1)', border: '1px solid rgba(68, 255, 136, 0.25)', color: 'var(--success)' }}>
          {tp('Устройство яхты', 'Yacht anatomy', 'Budowa jachtu',
            { es: 'Anatomía del velero', fr: 'Anatomie du voilier', de: 'Aufbau der Yacht', it: 'Anatomia della barca' })}
        </div>}
        <p className="text-[var(--text-secondary)] leading-relaxed max-w-2xl">
          {tp(
            'Нажми на точку на яхте - узнай название и зачем это нужно на борту.',
            'Choose a point on the yacht to learn its name and why it matters on board.',
            'Wybierz punkt na jachcie - poznasz jego nazwę i dowiesz się, do czego służy na pokładzie.',
            {
              es: 'Elige un punto del velero para ver su nombre y para qué sirve a bordo.',
              fr: 'Choisis un point du voilier pour voir son nom et son rôle à bord.',
              de: 'Wähle einen Punkt der Yacht, um den Namen und seine Funktion an Bord zu sehen.',
              it: 'Scegli un punto della barca per vedere il nome e a cosa serve a bordo.',
            },
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4 sm:gap-6">
        {/* 3D viewer with all 17 hotspots + 5 camera projections. */}
        <div className="card p-3 sm:p-4 self-start lg:sticky lg:top-20">
          <YachtViewer3D
            parts={anatomyParts}
            activeId={activeId}
            onSelect={setActiveId}
            pickName={(p) => legacyPick(p, 'name', lang)}
            viewLabels={{
              threeQuarter: tp('3/4', '3/4', '3/4', { es: '3/4', fr: '3/4', de: '3/4', it: '3/4' }),
              top: tp('Сверху', 'Top', 'Z góry',
                { es: 'Arriba', fr: 'Dessus', de: 'Oben', it: "Dall'alto" }),
              side: tp('Сбоку', 'Side', 'Z boku',
                { es: 'Lateral', fr: 'Côté', de: 'Seitlich', it: 'Lato' }),
              bow: tp('С носа', 'Bow', 'Z dziobu',
                { es: 'Proa', fr: 'Avant', de: 'Bug', it: 'Prua' }),
              stern: tp('С кормы', 'Stern', 'Z rufy',
                { es: 'Popa', fr: 'Arrière', de: 'Heck', it: 'Poppa' }),
              fullscreen: tp('Во весь экран', 'Fullscreen', 'Pełny ekran',
                { es: 'Pantalla completa', fr: 'Plein écran', de: 'Vollbild', it: 'Schermo intero' }),
              exitFullscreen: tp('Свернуть', 'Exit fullscreen', 'Zamknij pełny ekran',
                { es: 'Salir de pantalla completa', fr: 'Quitter le plein écran', de: 'Vollbild verlassen', it: 'Esci da schermo intero' }),
            }}
            loadingLabel={tp('Загружаю 3D...', 'Loading 3D...', 'Ładowanie 3D...',
              { es: 'Cargando 3D...', fr: 'Chargement 3D...', de: '3D wird geladen...', it: 'Caricamento 3D...' })}
            // Words for a finger and a mouse alike (audit 2026-11-28, finding 15: "click" on a phone).
            hintLabel={tl({
              ru: 'Тяни, чтобы повернуть · нажми на точку · кнопки сверху меняют вид',
              en: 'Drag to turn · choose a point · the top buttons change the view',
              pl: 'Przeciągnij, aby obrócić · wybierz punkt · przyciski u góry zmieniają widok',
              es: 'Arrastra para girar · elige un punto · los botones de arriba cambian la vista',
              fr: 'Fais glisser pour tourner · choisis un point · les boutons du haut changent la vue',
              de: 'Ziehen zum Drehen · Punkt wählen · die Tasten oben wechseln die Ansicht',
              it: 'Trascina per ruotare · scegli un punto · i pulsanti in alto cambiano la vista',
            })}
          />
          <div className="mt-3 text-xs text-[var(--text-muted)] text-center">
            {tl({
              ru: 'Длина 13,86\u00a0м · ширина 4,21\u00a0м · осадка 2,18\u00a0м · мачта около 19,9\u00a0м',
              en: 'Length 13.86\u00a0m · beam 4.21\u00a0m · draft 2.18\u00a0m · mast about 19.9\u00a0m',
              pl: 'Długość 13,86\u00a0m · szerokość 4,21\u00a0m · zanurzenie 2,18\u00a0m · maszt około 19,9\u00a0m',
              es: 'Eslora 13,86\u00a0m · manga 4,21\u00a0m · calado 2,18\u00a0m · mástil de unos 19,9\u00a0m',
              fr: 'Longueur 13,86\u00a0m · largeur 4,21\u00a0m · tirant d\'eau 2,18\u00a0m · mât d\'environ 19,9\u00a0m',
              de: 'Länge 13,86\u00a0m · Breite 4,21\u00a0m · Tiefgang 2,18\u00a0m · Mast etwa 19,9\u00a0m',
              it: 'Lunghezza 13,86\u00a0m · larghezza 4,21\u00a0m · pescaggio 2,18\u00a0m · albero di circa 19,9\u00a0m',
            })}
          </div>
        </div>

        {/* Info panel */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          {active ? (
            <div className="card p-5">
              <div className="text-xs text-[var(--text-muted)] mb-1">
                {tp('Деталь', 'Part', 'Element',
                  { es: 'Parte', fr: 'Pièce', de: 'Teil', it: 'Parte' })}
              </div>
              <h2 className="text-2xl font-bold mb-4 text-[var(--text-primary)]">
                {legacyPick(active, 'name', lang)}
              </h2>

              {/* Package 32: every part has both visuals, the same ones in every section that shows it. */}
              <PartVisuals id={active.id} name={legacyPick(active, 'name', lang)} className="mb-4"
                labels={{ diagram: UI_TERMS.visualDiagram[lang], picture: UI_TERMS.visualOnBoat[lang] }} />

              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                    {tp('Что это', 'What it is', 'Co to jest',
                      { es: 'Qué es', fr: 'Qu\'est-ce que c\'est', de: 'Was ist das', it: "Cos'è" })}
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {legacyPick(active, 'desc', lang)}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                  <div className="text-xs uppercase tracking-wider mb-1 text-[var(--text-secondary)]">
                    {tp('На борту', 'On board', 'Na pokładzie',
                      { es: 'A bordo', fr: 'À bord', de: 'An Bord', it: 'A bordo' })}
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {legacyPick(active, 'useOnBoard', lang)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="card p-5 text-sm text-[var(--text-muted)]">
              {tp('Нажми на точку на модели', 'Choose a point on the model', 'Wybierz punkt na modelu',
                { es: 'Elige un punto del modelo', fr: 'Choisis un point du modèle', de: 'Wähle einen Punkt am Modell', it: 'Scegli un punto sul modello' })}
            </div>
          )}

          {/* Quick jump list */}
          <div className="card p-3 mt-3">
            <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-2">
              {tp('Все детали', 'All parts', 'Wszystkie elementy',
                { es: 'Todas las partes', fr: 'Toutes les pièces', de: 'Alle Teile', it: 'Tutte le parti' })}
            </div>
            <div className="grid grid-cols-2 gap-1">
              {anatomyParts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setActiveId(p.id)}
                  aria-pressed={activeId === p.id}
                  className="text-left text-sm min-h-11 px-2 py-2 rounded transition"
                  style={{
                    background: activeId === p.id ? 'rgba(0, 212, 255, 0.15)' : 'transparent',
                    color: activeId === p.id ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                  }}
                >
                  {legacyPick(p, 'name', lang)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-[var(--text-muted)] mt-6 text-center">
        {tp(
          'Учебная круизная яхта, общая с симулятором. Это не точная копия серийной модели.',
          'The training cruiser shared with the simulator. It is not an exact production-yacht replica.',
          'Jacht szkoleniowy wspólny z symulatorem. Nie jest dokładną kopią jachtu seryjnego.',
          {
            es: 'Crucero didáctico compartido con el simulador. No es una réplica exacta de un yate de serie.',
            fr: "Voilier pédagogique commun au simulateur, sans être la réplique exacte d'un modèle de série.",
            de: 'Schulungsyacht aus dem Simulator, keine exakte Kopie einer Serienyacht.',
            it: 'Barca didattica condivisa con il simulatore, non una replica esatta di un modello di serie.',
          },
        )}
      </p>

      {/* Infographic posters in RU + EN. The component renders nothing
          if the active locale isn't RU or EN. */}
      <AnatomyPosters />

      <ContentFooterNav page="/anatomy" />
    </div>
  );
}
