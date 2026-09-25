import type { FC } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MINE_BLAST_MS } from '@/components/ui/mine-plate';
import { JudgeScreen } from '@/components/game/judge-screen';
import type { JudgeBombWord } from '@/components/game/judge-screen';
import { playerDisplayName, teamDisplayName, tempoDurationSec } from '@/game';
import { useFinalTurnChip } from '@/hooks/use-final-twist';
import type { FinalTwistId, ActivePrank, Player, Team, Tempo } from '@/game';
import { useHaptics } from '@/hooks/use-haptics';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useTimer } from '@/hooks/use-timer';

type JudgeStepProps = {
  /** §6: телефон вернулся к минирующей команде — она и судит. */
  miningTeam: Team;
  explainingTeam: Team;
  explainer: Player | null;
  round: number;
  /** §10 п.6: подвох партии — для чипа правил финального хода. */
  finalTwist: FinalTwistId | null;
  /** Темп, который выбрал объясняющий: от него длительность хода. */
  tempo: Tempo;
  targetWord: string;
  /** Все вписанные мины по порядку — снятая разминированием тоже (правила 1.18). */
  bombWords: readonly string[];
  /** Индекс снятой мины в `bombWords`; null — не разминировали. */
  disarmedBombIndex: number | null;
  /** §8, EASY: уже сработавшие мины; в остальных режимах список всегда пуст. */
  hitBombWords: readonly string[];
  activePrank: ActivePrank | null;
  /** Идёт ли ход: `RUNNING` против `JUDGE_SETUP` (§15). */
  isRunning: boolean;
  /** Момент истечения таймера темпа; null — ход ещё не начали. */
  deadlineAt: number | null;
  /** Отметка паузы партии: пока она есть, таймер стоит (правила 1.23). */
  pausedAt: number | null;
  onStart: () => void;
  onGuessed: () => void;
  onHitBomb: (bombWord: string) => void;
  /** JUDGE-06: судья подтвердил, что время вышло без отгадки. */
  onTimedOut: () => void;
  /**
   * HARDCORE (правила 1.25): отмечено неверных ответов и сколько их на ход;
   * null — в режиме ответы не считают.
   */
  answers: { used: number; total: number } | null;
  onWrongAnswer: () => void;
  onQuit: () => void;
};

/**
 * Состояния `JUDGE_SETUP` и `RUNNING` автомата §15 на одном экране (§6 экран 3).
 *
 * Разделять их незачем: до «Старта» и после на экране одно и то же — слово,
 * мины и таймер, — меняется только то, идёт ли отсчёт и живы ли кнопки мин.
 */
export const JudgeStep: FC<JudgeStepProps> = ({
  miningTeam,
  explainingTeam,
  explainer,
  round,
  finalTwist,
  tempo,
  targetWord,
  bombWords,
  disarmedBombIndex,
  hitBombWords,
  activePrank,
  isRunning,
  deadlineAt,
  pausedAt,
  onStart,
  onGuessed,
  onHitBomb,
  onTimedOut,
  onQuit,
  answers,
  onWrongAnswer,
}) => {
  const { t } = useTranslation('judge');
  const { t: tShop } = useTranslation('shop');
  const { t: tExplainer } = useTranslation('explainer');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();
  const haptics = useHaptics();

  // Правила 1.26: «Мимо» отзывается в руку — иначе нажатие не заметить,
  // меняется только маркер, а судья в этот момент смотрит в комнату.
  const onMiss = (): void => {
    haptics.miss();
    onWrongAnswer();
  };

  // Ноль таймера больше не закрывает ход сам (правила 1.16): он задаёт вопрос,
  // и молчание означает TIMEOUT — то же, что было раньше.
  const { remainingSec, isExpired } = useTimer({ deadlineAt, frozenAt: pausedAt });
  /** Мина, которая сейчас рвётся: экран придерживает исход на время анимации. */
  const [blastingWord, setBlastingWord] = useState<string | null>(null);
  const blastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (blastTimerRef.current !== null) clearTimeout(blastTimerRef.current);
    },
    [],
  );

  /**
   * Касание мины рвёт её и уводит исход в правила — без переспроса (§6 экран 3):
   * промах по соседней ничего не меняет, исход у всех один. Исход придержан
   * ровно на время взрыва, иначе в NORMAL анимацию срезал бы переход на итоги.
   */
  const onBombPress = useCallback(
    (bombWord: string): void => {
      setBlastingWord(bombWord);
      haptics.blast();
      blastTimerRef.current = setTimeout(() => {
        onHitBomb(bombWord);
        // В EASY ход после подрыва идёт дальше: взрыв кончился, и без сброса
        // окно «Время вышло» на нуле так и не появилось бы.
        setBlastingWord(null);
      }, MINE_BLAST_MS);
    },
    [haptics, onHitBomb],
  );

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);
  // До старта полоса стоит полной: место под таймер занято, но отсчёта нет.
  // «Полвремени» (§10 п.6): та же длительность, что у дедлайна хода.
  const totalSec = tempoDurationSec(tempo, round, finalTwist);
  const finalChip = useFinalTurnChip(round, finalTwist);
  const bombs: readonly JudgeBombWord[] = bombWords.map((word, index) => ({
    word,
    isDisarmed: index === disarmedBombIndex,
    isBlasting: word === blastingWord,
    // В EASY мина тухнет по факту подрыва, в остальных режимах ход к этому
    // моменту уже кончился — потухшей её увидит разве что кадр перехода.
    isHit: hitBombWords.includes(word),
  }));

  const screen = (
    <JudgeScreen
      bombWords={bombs}
      // До старта ярлык не зовёт нажимать: нажимать ещё нечего и не на что.
      bombWordsLabel={isRunning ? t('bombWordsLabel') : t('bombWordsLabelIdle')}
      finalChip={finalChip}
      prank={
        activePrank === null
          ? null
          : {
              label: t('prankLabel'),
              name: tShop(`pranks.${activePrank.prank.id}.name`),
              description: tShop(`pranks.${activePrank.prank.id}.description`),
            }
      }
      emptyLabel={t('bombWordsEmpty')}
      explainerLabel={
        explainerName === null ? t('explainsTeam') : t('explains', { player: explainerName })
      }
      guessedLabel={t('guessed')}
      isRunning={isRunning}
      judgingLabel={t('judging', { team: teamDisplayName(teamNames, miningTeam) })}
      quitLabel={tQuit('confirm')}
      roundLabel={t('roundLabel', { round })}
      secretLabel={t('secret')}
      startLabel={t('start')}
      targetWord={targetWord}
      tempoLabel={t('tempoChip', {
        tempo: tExplainer(`tempo.options.${tempo}`),
        seconds: totalSec,
      })}
      timer={{ remainingSec: deadlineAt === null ? totalSec : remainingSec, totalSec }}
      wordLabel={t('wordLabel')}
      // «Угадали!» без переспроса (правила 1.18): кнопку жмут, когда в
      // комнате уже кричат, и окно в этот момент читалось как тормоз.
      answers={
        answers === null
          ? null
          : {
              ...answers,
              missLabel: t('answers.miss'),
              leftLabel: t('answers.left', {
                left: answers.total - answers.used,
                total: answers.total,
              }),
              onMiss: onMiss,
            }
      }
      onGuessed={onGuessed}
      onHitBomb={onBombPress}
      onQuit={onQuit}
      onStart={onStart}
    />
  );

  return (
    <>
      {screen}

      {/* Вопрос последней секунды: слово названо, а палец не успел. Оба ответа
          решают исход хода, поэтому окно не закрывается молча — ни крестика, ни
          касания мимо (правила 1.18): «нет» сказано кнопкой, а не жестом. */}
      {isExpired && blastingWord === null && (
        <ConfirmDialog
          closeLabel={t('timeoutConfirm.decline')}
          confirmLabel={t('timeoutConfirm.confirm')}
          declineLabel={t('timeoutConfirm.decline')}
          isDismissible={false}
          note={t('timeoutConfirm.note')}
          testID="judge.timeout-dialog"
          title={t('timeoutConfirm.title')}
          onClose={onTimedOut}
          onConfirm={onGuessed}
        />
      )}
    </>
  );
};
