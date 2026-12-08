// Two children, one board (Build 18): two picture avatars take turns on a big panel. Each child plays the same lesson
// on a fresh board and keeps their own stars; when both have had their turn, the next lesson starts with the other
// child. Pure functions, so the rules are tested without a browser.
import {unlockedLessons} from './store.js';

/** where a pair starts: the first lesson open for both that one of them has not done yet (else the first lesson) */
export function firstLessonFor(lessons, a, b, openAll = false) {
  const oa = unlockedLessons(lessons, a, openAll), ob = unlockedLessons(lessons, b, openAll);
  return (lessons.find((l) => oa.has(l.id) && ob.has(l.id) && (!a?.stars?.[l.id] || !b?.stars?.[l.id])) || lessons[0]).id;
}
/** a new round: lesson, who starts (0 or 1), whose turn, and who has played it */
export const startRound = (lessonId, first = 0) => ({lessonId, first, turn: first, played: [false, false]});
/**
 * After the child whose turn it is finished (passed = true) or gave the turn away (passed = false): the other child
 * plays the same lesson, or – when both have played – the next lesson starts with the child who went second.
 */
export function nextTurn(round, lessons, passed = true) {
  const played = round.played.map((p, i) => p || (passed && i === round.turn));
  const other = 1 - round.turn;
  if (!played[other]) return {...round, turn: other, played};
  if (!passed) return {...round, turn: other, played};   // both played already: giving the turn away just swaps
  const i = lessons.findIndex((l) => l.id === round.lessonId), next = lessons[i + 1];
  if (!next) return {...round, played, done: true};
  return startRound(next.id, 1 - round.first);
}
/** the voice line that names whose turn it is: the animal, or the colour when both children chose the same animal */
export function turnLine(pair, profiles, turn) {
  const me = profiles[pair[turn]], other = profiles[pair[1 - turn]];
  if (!me) return 'p.start';
  return other && other.animal === me.animal ? `p.col.${me.color}` : `p.turn.${me.animal}`;
}
