# Languages in DUET Jugnu (Build 12)

DUET Jugnu shows every page in English, हिन्दी or Hinglish (Hindi in Latin letters).

- One language for the whole app: `src/i18n/lang.js` (store, `useLang()`, `text()`); the switch is `src/i18n/LangSwitch.jsx`
  (top bar; Titli Blocks has its own on the purple bar; the lessons, Python Blocks, the Challenge and the KG adult area set the
  same language). It is kept on the device (`duetjugnu.lang`), can be given as `?lang=en|hi|hng` (also `#/kg?lang=hi`), and
  follows the DUET STEM LMS (`duetlms.lang`, same website) when opened from the LMS or when DUET Jugnu has no choice of its own.
- Words: `src/i18n/shell.js` (shell, home, first steps, My projects, mascot), `src/junior/i18n.js` (Titli Blocks: blocks, help,
  start events, conditions, units, editor words), `src/kg/i18n.js` (KG adult area and screen-reader names),
  `src/pyblocks/i18n.js`, `src/challenge/` (t3 texts and `errors.js`, the server's answers: words for its `key` when it sends one, else for its
  `code` – the codes are the same as before Build 12 – else the server's own text). Rows are `[English, हिन्दी, Hinglish]`.
- Status lines that stay on screen (Titli Blocks' status, the restore message) keep a key, not finished words, so they
  change language with the switch.
- Devanagari font: Mukta (SIL OFL 1.1, `public/fonts/mukta-OFL.txt`) is bundled for Devanagari letters only, named as DM Sans /
  Manrope with a `unicode-range`, so Hindi shows offline and on devices without Hindi fonts.
- Guard: `node --test tools/i18n/i18n-guard.test.mjs` (part of `npm test`) fails when a text lacks a language, when Hindi is the
  English copied, when Hinglish is in Devanagari, when `{placeholders}` differ, or when a translated screen gets hard-coded English
  (also in a `{`…`}` label whose `${}` is not a translated text).
- Voice prompts of the KG course are English or Hindi only (Hinglish uses the Hindi voice); the adult area says so.
