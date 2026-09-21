import type { FC } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MINE_BLAST_MS } from '@/components/ui/mine-plate';
import { JudgeScreen } from '@/components/game/judge-screen';
import type { JudgeBombWord } from '@/components/game/judge-screen';
import { GameConfig, playerDisplayName, teamDisplayName } from '@/game';
import type { ActiveCurse, Player, Team, Tempo } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useTimer } from '@/hooks/use-timer';

type JudgeStepProps = {
  /** §6: телефон вернулся к ловушечной команде — она и судит. */
  trappingTeam: Team;
  explainingTeam: Team;
  explainer: Player | null;
  round: number;
  /** Темп, который выбрал объясняющий: от него длительность хода. */
  tempo: Tempo;
  targetWord: string;
  /** Мины без снятой разминированием — её вычеркнул автомат хода (§6). */
  bombWords: readonly string[];
  /** §8, EASY: уже сработавшие мины; в остальных режимах список всегда пуст. */
  hitBombWords: readonly string[];
  activeCurse: ActiveCurse | null;
  /** Идёт ли ход: `RUNNING` против `JUDGE_SETUP` (§15). */
  isRunning: boolean;
  /** Момент истечения таймера темпа; null — ход ещё не начали. */
  deadlineAt: number | null;
  onStart: () => void;
  onGuessed: () => void;
  onHitBomb: (bombWord: string) => void;
  /** JUDGE-06: судья подтвердил, что время вышло без отгадки. */
  onTimedOut: () => void;
  onQuit: () => void;
};

/**
 * Состояния `JUDGE_SETUP` и `RUNNING` автомата §15 на одном экране (§6 экран 3).
 *
 * Разделять их незачем: до «Старта» и после на экране одно и то же — слово,
 * мины и таймер, — меняется только то, идёт ли отсчёт и живы ли кнопки мин.
 */
export const JudgeStep: FC<JudgeStepProps> = ({
  trappingTeam,
  explainingTeam,
  explainer,
  round,
  tempo,
  targetWord,
  bombWords,
  hitBombWords,
  activeCurse,
  isRunning,
  deadlineAt,
  onStart,
  onGuessed,
  onHitBomb,
  onTimedOut,
  onQuit,
}) => {
  const { t } = useTranslation('judge');
  const { t: tShop } = useTranslation('shop');
  const { t: tExplainer } = useTranslation('explainer');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();

  // Ноль таймера больше не закрывает ход сам (правила 1.16): он задаёт вопрос,
  // и молчание означает TIMEOUT — то же, что было раньше.
  const { remainingSec, isExpired } = useTimer({ deadlineAt });
  /** Мина, которая сейчас рвётся: экран придерживает исход на время анимации. */
  const [blastingWord, setBlastingWord] = useState<string | null>(null);
  /** Судья нажал «Угадали!» и отвечает на переспрос (§6 экран 3). */
  const [isGuessAsked, setGuessAsked] = useState(false);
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
      blastTimerRef.current = setTimeout(() => onHitBomb(bombWord), MINE_BLAST_MS);
    },
    [onHitBomb],
  );

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);
  // До старта полоса стоит полной: место под таймер занято, но отсчёта нет.
  const totalSec = GameConfig.tempo[tempo].durationSec;
  const bombs: readonly JudgeBombWord[] = bombWords.map((word) => ({
    word,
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
      curse={
        activeCurse === null
          ? null
          : {
              label: t('curseLabel'),
              name: tShop(`curses.${activeCurse.curse.id}.name`),
              description: tShop(`curses.${activeCurse.curse.id}.description`),
            }
      }
      emptyLabel={t('bombWordsEmpty')}
      explainerLabel={
        explainerName === null ? t('explainsTeam') : t('explains', { player: explainerName })
      }
      guessedLabel={t('guessed')}
      isRunning={isRunning}
      judgingLabel={t('judging', { team: teamDisplayName(teamNames, trappingTeam) })}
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
      onGuessed={() => setGuessAsked(true)}
      onHitBomb={onBombPress}
      onQuit={onQuit}
      onStart={onStart}
    />
  );

  return (
    <>
      {screen}

      {isGuessAsked && (
        <ConfirmDialog
          closeLabel={t('guessConfirm.close')}
          confirmLabel={t('guessConfirm.confirm')}
          declineLabel={t('guessConfirm.decline')}
          note={t('guessConfirm.note')}
          testID="judge.guessed-dialog"
          title={t('guessConfirm.title')}
          onClose={() => setGuessAsked(false)}
          onConfirm={onGuessed}
        />
      )}

      {/* Вопрос последней секунды: слово названо, а палец не успел. Молчание —
          это TIMEOUT, то есть ровно то, что и было бы без вопроса. Пока открыт
          переспрос «Точно угадали?», этот вопрос не лезет поверх: ответ «нет»
          сам приведёт к нему следующим кадром. */}
      {isExpired && blastingWord === null && !isGuessAsked && (
        <ConfirmDialog
          closeLabel={t('timeoutConfirm.close')}
          confirmLabel={t('timeoutConfirm.confirm')}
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
