import { useTranslation } from 'react-i18next';

import { GameConfig, isFinalRound } from '@/game';
import type { FinalTwistId } from '@/game';

export type FinalTwistText = { name: string; description: string };

/**
 * §10 п.6: название и описание подвоха финала. Числа — из конфига («Мин +2»
 * берёт `finalTwistMines`), «Прогулка» — из подписей темпа: одно место на
 * экран входа в финал и на чипы финальных ходов.
 */
export const useFinalTwistText = (): ((twist: FinalTwistId) => FinalTwistText) => {
  const { t } = useTranslation('final');
  const { t: tExplainer } = useTranslation('explainer');

  return (twist) => {
    switch (twist) {
      case 'MORE_MINES':
        return {
          name: t('twists.MORE_MINES.name', { count: GameConfig.finalTwistMines }),
          description: t('twists.MORE_MINES.description', { count: GameConfig.finalTwistMines }),
        };
      case 'BLIND_TEMPO':
        return {
          name: t('twists.BLIND_TEMPO.name'),
          description: t('twists.BLIND_TEMPO.description', {
            walk: tExplainer('tempo.options.NORMAL'),
          }),
        };
    }
  };
};

/**
 * §10 п.5–6, FINAL-08/09: строка правил финала на экранах хода — «Финал: без
 * жестов · Мин +2». null — ход не финальный или подвох ещё не вытянут.
 */
export const useFinalTurnChip = (round: number, finalTwist: FinalTwistId | null): string | null => {
  const { t } = useTranslation('final');
  const twistText = useFinalTwistText();

  if (!isFinalRound(round) || finalTwist === null) return null;

  return t('turnChip', { twist: twistText(finalTwist).name });
};
