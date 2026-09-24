import type { TFunction } from 'i18next';

import type { CatEmotion } from '@/components/ui/mascot-cat-shapes';
import type { TurnResultTone } from '@/components/game/turn-result-screen';
import type { TurnOutcome } from '@/game';

/** Факты хода, из которых складывается приговор (§8 уже посчитан правилами). */
export type TurnResultFacts = {
  outcome: TurnOutcome;
  /** Имя объясняющего; null — игроков не вводили, говорим про команду. */
  explainerName: string | null;
  /** Мина, на которой подорвались; в EASY — последняя из сработавших. */
  hitBombWord: string | null;
  targetWord: string;
  /** Подпись выбранного темпа — «Молния»; в приговоре она объясняет цену. */
  tempoName: string;
  /** Начисление объясняющей команде: цена слова с множителями. */
  pointsExplaining: number;
  /** §8, EASY: минирующая команда зарабатывает на подрывах даже при GUESSED. */
  pointsMining: number;
};

/** Всё, чем один исход отличается от другого: тон, картинка и четыре строки. */
export type TurnResultCopy = {
  tone: TurnResultTone;
  catEmotion: CatEmotion;
  headline: string;
  verdict: string;
  explainingNote: string;
  miningNote: string;
};

/** «+1» и «±0» — знак и ноль пишутся по-разному в разных языках, поэтому из локали. */
export const deltaLabel = (delta: number, t: TFunction<'result'>): string =>
  delta === 0 ? t('deltaZero') : t('delta', { delta: delta > 0 ? `+${delta}` : String(delta) });

/**
 * Тексты и тон исхода (§6 экран 4, SCORE-01…05).
 *
 * Вынесено из шага, потому что это единственное, чем исходы отличаются:
 * экран у них общий, а разрастаться подписями он не должен.
 */
export const turnResultCopy = (facts: TurnResultFacts, t: TFunction<'result'>): TurnResultCopy => {
  if (facts.outcome === 'GUESSED') {
    return {
      tone: 'success',
      catEmotion: 'success',
      headline: t('guessed.headline'),
      verdict: t('guessed.verdict', {
        word: facts.targetWord,
        tempo: facts.tempoName,
        points: facts.pointsExplaining,
      }),
      explainingNote: t('guessed.explainingNote'),
      // В EASY мины могли сработать, а слово всё равно назвали: строка обязана
      // объяснять своё число, иначе плюс у соперника читается как опечатка.
      miningNote: facts.pointsMining > 0 ? t('guessed.miningPaid') : t('guessed.miningNote'),
    };
  }

  if (facts.outcome === 'TIMEOUT') {
    return {
      // Томатный, как подрыв: это цвет таймеров. Отличает исход кот-опоздун
      // с будильником над головой, а не оттенок подложки.
      tone: 'danger',
      catEmotion: 'late',
      headline: t('timeout.headline'),
      verdict: t('timeout.verdict', { word: facts.targetWord }),
      explainingNote: t('timeout.explainingNote'),
      // В EASY до истечения могли сработать мины (§8) — подпись объясняет плюс.
      miningNote: facts.pointsMining > 0 ? t('timeout.miningPaid') : t('timeout.miningNote'),
    };
  }

  if (facts.outcome === 'ANSWERS_OUT') {
    return {
      // Правила 1.25, SCORE-13: провал по счётчику, как и время, — томатный.
      // Отличает исход грустный кот, а не оттенок подложки.
      tone: 'danger',
      catEmotion: 'sad',
      headline: t('answersOut.headline'),
      verdict: t('answersOut.verdict', { word: facts.targetWord }),
      explainingNote: t('answersOut.explainingNote'),
      miningNote: t('answersOut.miningNote'),
    };
  }

  return {
    tone: 'danger',
    catEmotion: 'blasted',
    headline: t('bombHit.headline'),
    verdict:
      facts.hitBombWord === null
        ? t('bombHit.verdictUnknown')
        : facts.explainerName === null
          ? t('bombHit.verdictTeam', { word: facts.hitBombWord })
          : t('bombHit.verdict', { player: facts.explainerName, word: facts.hitBombWord }),
    explainingNote: t('bombHit.explainingNote'),
    miningNote: t('bombHit.miningNote'),
  };
};
