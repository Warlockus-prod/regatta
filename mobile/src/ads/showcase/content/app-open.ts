/** Copy of the app launch scene (App Open format). */
export const APP_OPEN_TEXT = {
  lead: {
    ru: 'Реклама при открытии стоит между заставкой и первым экраном: на весь экран, с названием приложения сверху, и закрывается сама через 5 секунд.',
    en: 'An app open ad stands between the splash screen and the first screen: full screen, with the app name on top, and it closes by itself after 5 seconds.',
    pl: 'Reklama przy otwarciu stoi między ekranem powitalnym a pierwszym ekranem: na cały ekran, z nazwą aplikacji u góry, i zamyka się sama po 5 sekundach.',
    es: 'El anuncio de apertura aparece entre la pantalla de inicio y la primera pantalla: a pantalla completa, con el nombre de la app arriba, y se cierra solo a los 5 segundos.',
    fr: "La publicité d'ouverture se place entre l'écran de lancement et le premier écran : plein écran, le nom de l'app en haut, et elle se ferme seule au bout de 5 secondes.",
    de: 'Die App-Open-Anzeige steht zwischen Startbildschirm und erstem Bildschirm: im Vollbild, mit dem App-Namen oben, und schließt sich nach 5 Sekunden selbst.',
    it: "L'annuncio di apertura sta tra la schermata iniziale e la prima schermata: a schermo intero, con il nome dell'app in alto, e si chiude da solo dopo 5 secondi.",
  },
  rules: {
    ru: 'Обычно не чаще раза в 4 часа и никогда при первом запуске. Здесь он открывается только по кнопке: при настоящем запуске Week to Regatta рекламы нет.',
    en: 'Usually no more than once every 4 hours and never on the first launch. Here it opens only from the button: a real launch of Week to Regatta shows no ad.',
    pl: 'Zwykle nie częściej niż raz na 4 godziny i nigdy przy pierwszym uruchomieniu. Tutaj otwiera się tylko przyciskiem: przy prawdziwym uruchomieniu Week to Regatta reklamy nie ma.',
    es: 'Normalmente no más de una vez cada 4 horas y nunca en el primer inicio. Aquí solo se abre con el botón: al abrir de verdad Week to Regatta no hay anuncio.',
    fr: "En général pas plus d'une fois toutes les 4 heures et jamais au premier lancement. Ici, elle ne s'ouvre que par le bouton : un vrai lancement de Week to Regatta n'affiche aucune publicité.",
    de: 'Meist höchstens einmal in 4 Stunden und nie beim ersten Start. Hier öffnet sie sich nur über die Schaltfläche: Ein echter Start von Week to Regatta zeigt keine Werbung.',
    it: 'Di solito non più di una volta ogni 4 ore e mai al primo avvio. Qui si apre solo dal pulsante: un vero avvio di Week to Regatta non mostra pubblicità.',
  },
  show: { ru: 'Показать запуск', en: 'Show the launch', pl: 'Pokaż uruchomienie', es: 'Mostrar la apertura', fr: "Montrer l'ouverture", de: 'Start zeigen', it: "Mostra l'apertura" },
  continue: { ru: 'Продолжить в приложение', en: 'Continue to the app', pl: 'Przejdź do aplikacji', es: 'Continuar a la app', fr: "Continuer vers l'app", de: 'Weiter zur App', it: "Continua nell'app" },
  closesIn: { ru: 'Закроется через {n} с', en: 'Closes in {n} s', pl: 'Zamknie się za {n} s', es: 'Se cierra en {n} s', fr: 'Se ferme dans {n} s', de: 'Schließt in {n} s', it: 'Si chiude tra {n} s' },
  held: {
    ru: 'Технический вид: закрывается только кнопкой',
    en: 'Technical view: closes only with the button',
    pl: 'Widok techniczny: zamyka się tylko przyciskiem',
    es: 'Vista técnica: solo se cierra con el botón',
    fr: 'Vue technique : se ferme seulement avec le bouton',
    de: 'Technische Ansicht: schließt nur über die Schaltfläche',
    it: 'Vista tecnica: si chiude solo con il pulsante',
  },
} as const;
