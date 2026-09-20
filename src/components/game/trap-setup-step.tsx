import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { TrapSetupScreen } from '@/components/game/trap-setup-screen';
import type { BombWordField } from '@/components/game/trap-setup-screen';
import {
  GameConfig,
  TEAM_NAME_LISTS,
  bombWordCount,
  playerDisplayName,
  teamShortName,
  validateBombWord,
} from '@/game';
import type { ActiveCurse, Player, Team, TeamGameState } from '@/game';

type TrapSetupStepProps = {
  /** §6: телефон у ловушечной команды — она вписывает ловушки и судит. */
  trappingTeam: Team;
  trappingState: TeamGameState;
  explainingTeam: Team;
  explainer: Player | null;
  round: number;
  targetWord: string;
  extraTraps: number;
  activeCurse: ActiveCurse | null;
  isRevealed: boolean;
  onReveal: () => void;
  onChangeBombWords: (bombWords: readonly string[]) => void;
  onNext: () => void;
};

/**
 * Состояние `TRAP_SETUP` автомата §15.
 *
 * Сырой текст полей живёт здесь, а в ход уезжают только принятые значения:
 * отклонённое поле (дубликат, слово целиком, два слова) остаётся на экране с
 * ошибкой, но ловушкой не становится (TRAP-05, TRAP-06, TRAP-07).
 */
export const TrapSetupStep: FC<TrapSetupStepProps> = ({
  trappingTeam,
  trappingState,
  explainingTeam,
  explainer,
  round,
  targetWord,
  extraTraps,
  activeCurse,
  isRevealed,
  onReveal,
  onChangeBombWords,
  onNext,
}) => {
  const { t } = useTranslation('trap-setup');
  const { t: tRound } = useTranslation('round');
  const { t: tShop } = useTranslation('shop');

  // §12: норма раунда плюс докупленное; разминирование — забота объясняющего.
  const fieldCount = bombWordCount({ round, extraTraps, isDisarmed: false });
  const [values, setValues] = useState<readonly string[]>(() =>
    Array.from({ length: fieldCount }, () => ''),
  );

  /** Проверка поля против слова и **предыдущих** принятых: ошибку видит тот, кто повторился. */
  const checkAt = (index: number, all: readonly string[]) =>
    validateBombWord({
      raw: all[index] ?? '',
      targetWord,
      existingBombWords: all
        .slice(0, index)
        .filter(
          (value) => validateBombWord({ raw: value, targetWord, existingBombWords: [] }).isValid,
        ),
    });

  const fields: readonly BombWordField[] = values.map((value, index) => {
    const checked = checkAt(index, values);

    return {
      value,
      // Пустое поле — не ошибка: их допускают правила (TRAP-01, TRAP-03).
      errorText: checked.isValid || checked.error === 'EMPTY' ? null : t(`errors.${checked.error}`),
    };
  });

  const onChangeField = (index: number, value: string): void => {
    const next = values.map((current, i) => (i === index ? value : current));

    setValues(next);
    onChangeBombWords(
      next.filter((_, i) => checkAt(i, next).isValid).map((raw) => raw.trim().toLowerCase()),
    );
  };

  const explainerName =
    explainer === null
      ? null
      : playerDisplayName(TEAM_NAME_LISTS, explainingTeam.nounId, explainer);

  return (
    <TrapSetupScreen
      balanceLabel={tShop('balance', {
        team: teamShortName(TEAM_NAME_LISTS, trappingTeam),
        points: tShop('points', { count: trappingState.balance }),
      })}
      curseLabel={
        activeCurse === null
          ? null
          : t('curseChip', { curse: tShop(`curses.${activeCurse.curse.id}.name`) })
      }
      explainingLabel={t('explaining', {
        team: teamShortName(TEAM_NAME_LISTS, explainingTeam),
      })}
      fieldPlaceholder={t('fieldPlaceholder')}
      fields={fields}
      hint={explainerName === null ? t('hintTeam') : t('hint', { player: explainerName })}
      isRevealed={isRevealed}
      maxLength={GameConfig.maxBombWordLength}
      nextLabel={t('next')}
      revealButtonLabel={t('reveal.button')}
      revealNote={t('reveal.note')}
      revealTitle={t('reveal.title')}
      roundLabel={tRound('label', { round })}
      secretLabel={t('reveal.secret')}
      targetWord={targetWord}
      wordLabel={t('wordLabel', { team: teamShortName(TEAM_NAME_LISTS, explainingTeam) })}
      onChangeField={onChangeField}
      onNext={onNext}
      onReveal={onReveal}
    />
  );
};
