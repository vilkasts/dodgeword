import type { FC } from 'react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MineSetupScreen } from '@/components/game/mine-setup-screen';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import type { BombWordField } from '@/components/game/mine-setup-screen';
import {
  GameConfig,
  bombWordCount,
  moveItem,
  playerDisplayName,
  teamDisplayName,
  validateBombWord,
} from '@/game';
import type { ActivePrank, FinalTwistId, GameMode, Player, Team } from '@/game';
import { useMusic } from '@/hooks/use-music';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useFinalTurnChip } from '@/hooks/use-final-twist';
import { useTimer } from '@/hooks/use-timer';

/** Поле мины в шаге: ключ постоянный, место в списке — номер мины. */
type MineDraft = { key: number; value: string; isBlurred: boolean };

/**
 * Предупреждение под шторкой по режиму: хардкор пугает, обычный просто
 * говорит, сколько времени (MINE-02). В EASY таймера нет — ключ не нужен.
 */
const TIMER_NOTE_KEY = {
  EASY: 'reveal.timerNoteNormal',
  NORMAL: 'reveal.timerNoteNormal',
  HARDCORE: 'reveal.timerNote',
} as const satisfies Record<GameMode, string>;

type MineSetupStepProps = {
  /** §6: телефон у минирующей команды — она минирует и судит. */
  miningTeam: Team;
  explainingTeam: Team;
  explainer: Player | null;
  round: number;
  targetWord: string;
  extraMines: number;
  /** §10 п.6: подвох партии — «Мин +2» добавляет поля к норме финала. */
  finalTwist: FinalTwistId | null;
  activePrank: ActivePrank | null;
  isRevealed: boolean;
  /** §6: момент истечения таймера мин; null — таймера нет (EASY или шторка закрыта). */
  deadlineAt: number | null;
  /** Отметка паузы партии: пока она есть, таймер стоит (правила 1.23). */
  pausedAt: number | null;
  /**
   * §3.1, §5: от режима зависят норма мин (в EASY меньше) и таймер мин —
   * NORMAL 90 с, HARDCORE 45 с, EASY без него (правила 1.27); предупреждение
   * под шторкой — только там, где таймер есть.
   */
  gameMode: GameMode;
  onReveal: () => void;
  /** MINE-03: время вышло — ход уходит дальше с тем, что успели ввести. */
  onExpire: () => void;
  onChangeBombWords: (bombWords: readonly string[]) => void;
  onNext: () => void;
  /** Крестик в шапке: просит подтверждение выхода — окно живёт в маршруте (QUIT-01). */
  onQuit: () => void;
};

/**
 * Состояние `MINE_SETUP` автомата §15.
 *
 * Сырой текст полей живёт здесь, а в ход уезжают только принятые значения:
 * отклонённое поле (дубликат, слово целиком, два слова) остаётся на экране с
 * ошибкой, но миной не становится (MINE-05, MINE-06, MINE-07).
 */
export const MineSetupStep: FC<MineSetupStepProps> = ({
  miningTeam,
  explainingTeam,
  explainer,
  round,
  targetWord,
  extraMines,
  finalTwist,
  activePrank,
  isRevealed,
  deadlineAt,
  pausedAt,
  gameMode,
  onReveal,
  onExpire,
  onChangeBombWords,
  onNext,
  onQuit,
}) => {
  const { t } = useTranslation('mine-setup');
  // Правила 1.37, MINE-13: заставка — только интерфейс, в ход она не пишется.
  // Новый ход монтирует шаг заново, и заставка возвращается сама.
  const [isGatePassed, setGatePassed] = useState(false);
  const teamNames = useTeamNameLists();
  const { t: tShop } = useTranslation('shop');
  const { t: tQuit } = useTranslation('quit');
  // Музыка прикрытия: под неё команда обсуждает мины вслух. Живёт ровно столько,
  // сколько экран, — за его пределами играть нечему и незачем.
  const music = useMusic();
  // Переход к заслонке глушит звук до самого перехода: дальше телефон едет к
  // сопернику, и музыка там уже никого не прикрывает. Выход из партии глушит
  // маршрут — окно подтверждения живёт там (6.1.4).
  const { stop: stopMusic } = music;
  const onLeave = useCallback(() => {
    stopMusic();
    onNext();
  }, [stopMusic, onNext]);

  // Хук держит ссылку на колбэк сам; стабильная обёртка не даёт таймеру
  // перезапускаться на каждый набранный символ.
  const { remainingSec } = useTimer({
    deadlineAt,
    frozenAt: pausedAt,
    onExpire: useCallback(() => onExpire(), [onExpire]),
  });

  // §12: норма раунда плюс докупленное; разминирование — забота объясняющего.
  const fieldCount = bombWordCount({
    round,
    gameMode,
    finalTwist,
    extraMines,
    isDisarmed: false,
  });
  const mineTimerSec = GameConfig.modes[gameMode].mineSetupDurationSec;
  const finalChip = useFinalTurnChip(round, finalTwist);
  /**
   * Поля с постоянными ключами: их переставляют пальцем (правила 1.22), и всё,
   * что привязано к полю, обязано ехать вместе с ним. `isBlurred` — поле уже
   * дописали и покинули: возражать во время набора значит ругаться на первую
   * же букву — «п» и правда не слово, но человек ещё печатает «пляж».
   */
  const [drafts, setDrafts] = useState<readonly MineDraft[]>(() =>
    Array.from({ length: fieldCount }, (_, key) => ({ key, value: '', isBlurred: false })),
  );
  const values = drafts.map((draft) => draft.value);
  /**
   * Поле в режиме ввода (ключ, а не место: строку могли переставить). В покое
   * строка — текст, и её можно тянуть; поле ввода под жестом отдавало бы фокус
   * после первого символа (правила 1.22, как имя игрока в player-card).
   */
  const [editingKey, setEditingKey] = useState<number | null>(null);
  const editingIndex = drafts.findIndex((draft) => draft.key === editingKey);
  /** Спросили, точно ли уходим без единой мины (MINE-03). */
  const [isEmptyAsked, setEmptyAsked] = useState(false);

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

  const fields: readonly BombWordField[] = drafts.map((draft, index) => {
    const checked = checkAt(index, values);

    const isSilent =
      checked.isValid ||
      checked.error === 'EMPTY' || // пустое поле — не ошибка (MINE-01, MINE-03)
      !draft.isBlurred; // поле ещё набирают

    return {
      key: draft.key,
      value: draft.value,
      errorText: isSilent ? null : t(`errors.${checked.error}`),
      isArmed: checked.isValid,
    };
  });

  // MINE-03: считаются только принятые поля — пустые и отклонённые не в счёт.
  const acceptedCount = values.filter((_, index) => checkAt(index, values).isValid).length;
  // Пустое поле — не ошибка (MINE-03), а вот отклонённое держит ход на месте:
  // уйти к сопернику с «дом2» в списке нельзя.
  const hasRejectedField = values.some((_, index) => {
    const checked = checkAt(index, values);

    return !checked.isValid && checked.error !== 'EMPTY';
  });

  // Мины в store — принятые поля в порядке списка: номер мины — место в нём (MINE-09).
  const publish = (next: readonly MineDraft[]): void => {
    const nextValues = next.map((draft) => draft.value);

    setDrafts(next);
    onChangeBombWords(
      nextValues
        .filter((_, i) => checkAt(i, nextValues).isValid)
        .map((raw) => raw.trim().toLowerCase()),
    );
  };

  const onBlurField = (index: number): void => {
    const key = drafts[index]?.key;

    setDrafts((current) =>
      current.map((draft, i) => (i === index ? { ...draft, isBlurred: true } : draft)),
    );
    // Касание соседнего поля успевает включить его раньше, чем это поле
    // потеряет фокус: снимаем режим ввода, только если он всё ещё наш.
    setEditingKey((current) => (current === key ? null : current));
  };

  const onStartEditField = (index: number): void => setEditingKey(drafts[index]?.key ?? null);

  const onChangeField = (index: number, value: string): void =>
    publish(drafts.map((draft, i) => (i === index ? { ...draft, value } : draft)));

  // Правила 1.22, MINE-10: поле едет со своим словом, номера пересчитываются.
  const onMoveField = (from: number, to: number): void => publish(moveItem(drafts, from, to));

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);

  return (
    <>
      <MineSetupScreen
        counterLabel={t('counter', { done: acceptedCount, total: fieldCount })}
        finalChip={finalChip}
        prankLabel={
          activePrank === null
            ? null
            : t('prankChip', { prank: tShop(`pranks.${activePrank.prank.id}.name`) })
        }
        emptyOkNote={t('emptyOk')}
        fieldPlaceholder={t('fieldPlaceholder')}
        isNextDisabled={!isRevealed || hasRejectedField}
        forLabel={t('forTeam', { team: teamDisplayName(teamNames, explainingTeam) })}
        armedLabel={t('armed')}
        fields={fields}
        hint={explainerName === null ? t('hintTeam') : t('hint', { player: explainerName })}
        isMusicPlaying={music.isPlaying}
        isRevealed={isRevealed}
        maxLength={GameConfig.maxBombWordLength}
        miningLabel={t('mining', { team: teamDisplayName(teamNames, miningTeam) })}
        musicLabel={music.isPlaying ? t('music.stop') : t('music.play')}
        // Причина — на самой кнопке (CLAUDE.md): сначала слово, потом дефектная мина.
        nextLabel={!isRevealed ? t('nextUnseen') : hasRejectedField ? t('nextRejected') : t('next')}
        revealNote={t('reveal.note')}
        quitLabel={tQuit('confirm')}
        roundLabel={t('roundLabel', { round })}
        secretLabel={t('reveal.secret')}
        revealTimerNote={
          mineTimerSec === null ? null : t(TIMER_NOTE_KEY[gameMode], { seconds: mineTimerSec })
        }
        timer={
          deadlineAt === null || mineTimerSec === null
            ? null
            : { remainingSec, totalSec: mineTimerSec }
        }
        targetWord={targetWord}
        editingIndex={editingIndex === -1 ? null : editingIndex}
        onBlurField={onBlurField}
        onStartEditField={onStartEditField}
        onMoveField={onMoveField}
        onChangeField={onChangeField}
        // Ноль мин правила допускают, но выгоды в этом нет никакой: подрыва не
        // случится, очка за него не будет, а соперник пройдёт ход свободно.
        // Значит, это почти всегда промах — и его стоит переспросить.
        onNext={() => (acceptedCount === 0 ? setEmptyAsked(true) : onLeave())}
        onQuit={onQuit}
        onToggleMusic={music.toggle}
        onReveal={onReveal}
        gate={
          isRevealed || isGatePassed
            ? null
            : {
                note: t('gate.note'),
                tease: t('gate.tease', { team: teamDisplayName(teamNames, miningTeam) }),
                buttonLabel: t('gate.button', { team: teamDisplayName(teamNames, miningTeam) }),
                onPass: () => setGatePassed(true),
              }
        }
      />

      {isEmptyAsked && (
        <ConfirmDialog
          closeLabel={t('emptyConfirm.close')}
          confirmLabel={t('emptyConfirm.confirm')}
          note={t('emptyConfirm.note')}
          testID="mine-setup.empty-dialog"
          title={t('emptyConfirm.title')}
          onClose={() => setEmptyAsked(false)}
          onConfirm={onLeave}
        />
      )}
    </>
  );
};
