import type { TFunction } from 'i18next';

import type { CatMood } from '@/components/ui/cat';
import type { TurnResultProp, TurnResultTone } from '@/components/game/turn-result-screen';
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
  pointsTrapping: number;
};

/** Всё, чем один исход отличается от другого: тон, картинка и четыре строки. */
export type TurnResultCopy = {
  tone: TurnResultTone;
  catMood: CatMood;
  prop: TurnResultProp | null;
  headline: string;
  verdict: string;
  explainingNote: string;
  trappingNote: string;
};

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
      catMood: 'happy',
      prop: null,
      headline: t('guessed.headline'),
      verdict: t('guessed.verdict', {
        word: facts.targetWord,
        tempo: facts.tempoName,
        points: facts.pointsExplaining,
      }),
      explainingNote: t('guessed.explainingNote'),
      // В EASY мины могли сработать, а слово всё равно назвали: строка обязана
      // объяснять своё число, иначе плюс у соперника читается как опечатка.
      trappingNote:
        facts.pointsTrapping > 0 ? t('guessed.trappingPaid') : t('guessed.trappingNote'),
    };
  }

  if (facts.outcome === 'TIMEOUT') {
    return {
      // Томатный, как подрыв: это цвет таймеров. Отличает исход кот-опоздун
      // и звенящий будильник, а не оттенок подложки.
      tone: 'danger',
      catMood: 'late',
      prop: 'alarm-clock',
      headline: t('timeout.headline'),
      verdict: t('timeout.verdict', { word: facts.targetWord }),
      explainingNote: t('timeout.explainingNote'),
      // В EASY до истечения могли сработать мины (§8) — подпись объясняет плюс.
      trappingNote:
        facts.pointsTrapping > 0 ? t('timeout.trappingPaid') : t('timeout.trappingNote'),
    };
  }

  return {
    tone: 'danger',
    catMood: 'scared',
    prop: null,
    headline: t('bombHit.headline'),
    verdict:
      facts.hitBombWord === null
        ? t('bombHit.verdictUnknown')
        : facts.explainerName === null
          ? t('bombHit.verdictTeam', { word: facts.hitBombWord })
          : t('bombHit.verdict', { player: facts.explainerName, word: facts.hitBombWord }),
    explainingNote: t('bombHit.explainingNote'),
    trappingNote: t('bombHit.trappingNote'),
  };
};
