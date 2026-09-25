import { useTranslation } from 'react-i18next';

import { GameConfig, isFinalRound, tempoDurationSec } from '@/game';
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
      case 'NO_DISARM':
        return {
          name: t('twists.NO_DISARM.name'),
          description: t('twists.NO_DISARM.description'),
        };
      case 'HALF_TIME':
        // Секунды — той же функцией, что дедлайн хода: подпись не разойдётся с таймером.
        return {
          name: t('twists.HALF_TIME.name'),
          description: t('twists.HALF_TIME.description', {
            walk: tempoDurationSec('NORMAL', GameConfig.roundsTotal, 'HALF_TIME'),
            fast: tempoDurationSec('FAST', GameConfig.roundsTotal, 'HALF_TIME'),
            lightning: tempoDurationSec('LIGHTNING', GameConfig.roundsTotal, 'HALF_TIME'),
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
