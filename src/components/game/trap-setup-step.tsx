import type { FC } from 'react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { QuitGameDialog } from '@/components/game/quit-game-dialog';
import { TrapSetupScreen } from '@/components/game/trap-setup-screen';
import type { BombWordField } from '@/components/game/trap-setup-screen';
import {
  GameConfig,
  bombWordCount,
  playerDisplayName,
  teamDisplayName,
  validateBombWord,
} from '@/game';
import type { ActiveCurse, Player, Team } from '@/game';
import { useMusic } from '@/hooks/use-music';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useTimer } from '@/hooks/use-timer';

type TrapSetupStepProps = {
  /** §6: телефон у ловушечной команды — она минирует и судит. */
  trappingTeam: Team;
  explainingTeam: Team;
  explainer: Player | null;
  round: number;
  targetWord: string;
  extraTraps: number;
  activeCurse: ActiveCurse | null;
  isRevealed: boolean;
  /** §6: момент истечения таймера ловушек; null — таймера нет (не HARDCORE или шторка закрыта). */
  deadlineAt: number | null;
  /** §3.1: держит ли этот режим таймер ловушек вообще — от этого зависит предупреждение под шторкой. */
  hasTrapTimer: boolean;
  onReveal: () => void;
  /** TRAP-03: время вышло — ход уходит дальше с тем, что успели ввести. */
  onExpire: () => void;
  onChangeBombWords: (bombWords: readonly string[]) => void;
  onNext: () => void;
  /** Крестик в шапке: партия отбрасывается целиком, вечер цел (QUIT-02). */
  onQuit: () => void;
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
  explainingTeam,
  explainer,
  round,
  targetWord,
  extraTraps,
  activeCurse,
  isRevealed,
  deadlineAt,
  hasTrapTimer,
  onReveal,
  onExpire,
  onChangeBombWords,
  onNext,
  onQuit,
}) => {
  const { t } = useTranslation('trap-setup');
  const teamNames = useTeamNameLists();
  const { t: tShop } = useTranslation('shop');
  const { t: tQuit } = useTranslation('quit');
  const [isQuitAsked, setQuitAsked] = useState(false);
  // Музыка прикрытия: под неё команда обсуждает мины вслух. Живёт ровно столько,
  // сколько экран, — за его пределами играть нечему и незачем.
  const music = useMusic();
  // Оба выхода с экрана глушат звук до перехода: дальше телефон едет к сопернику
  // (или партия заканчивается), и музыка там уже никого не прикрывает.
  const { stop: stopMusic } = music;
  const onLeave = useCallback(() => {
    stopMusic();
    onNext();
  }, [stopMusic, onNext]);
  const onQuitGame = useCallback(() => {
    stopMusic();
    onQuit();
  }, [stopMusic, onQuit]);

  // Хук держит ссылку на колбэк сам; стабильная обёртка не даёт таймеру
  // перезапускаться на каждый набранный символ.
  const { remainingSec } = useTimer({
    deadlineAt,
    onExpire: useCallback(() => onExpire(), [onExpire]),
  });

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

  // TRAP-03: считаются только принятые поля — пустые и отклонённые не в счёт.
  const acceptedCount = values.filter((_, index) => checkAt(index, values).isValid).length;

  const onChangeField = (index: number, value: string): void => {
    const next = values.map((current, i) => (i === index ? value : current));

    setValues(next);
    onChangeBombWords(
      next.filter((_, i) => checkAt(i, next).isValid).map((raw) => raw.trim().toLowerCase()),
    );
  };

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);

  return (
    <>
      <TrapSetupScreen
        counterLabel={t('counter', { done: acceptedCount, total: fieldCount })}
        curseLabel={
          activeCurse === null
            ? null
            : t('curseChip', { curse: tShop(`curses.${activeCurse.curse.id}.name`) })
        }
        emptyOkNote={t('emptyOk')}
        fieldPlaceholder={t('fieldPlaceholder')}
        forLabel={t('forTeam', { team: teamDisplayName(teamNames, explainingTeam) })}
        fields={fields}
        hint={explainerName === null ? t('hintTeam') : t('hint', { player: explainerName })}
        isMusicPlaying={music.isPlaying}
        isRevealed={isRevealed}
        maxLength={GameConfig.maxBombWordLength}
        miningLabel={t('mining', { team: teamDisplayName(teamNames, trappingTeam) })}
        musicLabel={music.isPlaying ? t('music.stop') : t('music.play')}
        nextLabel={t('next')}
        revealButtonLabel={t('reveal.button')}
        revealNote={t('reveal.note')}
        quitLabel={tQuit('confirm')}
        revealTitle={null}
        roundLabel={t('roundLabel', { round })}
        secretLabel={t('reveal.secret')}
        revealTimerNote={
          hasTrapTimer ? t('reveal.timerNote', { seconds: GameConfig.trapSetupDurationSec }) : null
        }
        timer={
          deadlineAt === null ? null : { remainingSec, totalSec: GameConfig.trapSetupDurationSec }
        }
        targetWord={targetWord}
        teaseText={t('reveal.tease', { team: teamDisplayName(teamNames, trappingTeam) })}
        onChangeField={onChangeField}
        onNext={onLeave}
        onQuit={() => setQuitAsked(true)}
        onToggleMusic={music.toggle}
        onReveal={onReveal}
      />

      {isQuitAsked && (
        <QuitGameDialog
          closeLabel={tQuit('close')}
          confirmLabel={tQuit('confirm')}
          note={tQuit('note')}
          title={tQuit('title')}
          onClose={() => setQuitAsked(false)}
          onConfirm={onQuitGame}
        />
      )}
    </>
  );
};
