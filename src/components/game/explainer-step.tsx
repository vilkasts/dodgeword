import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { DisarmPanelContent } from '@/components/game/disarm-panel';
import { ExplainerScreen } from '@/components/game/explainer-screen';
import type { RingMineOption } from '@/components/game/mine-ring';
import type { RingMineState } from '@/components/game/ring-mine';
import {
  GameConfig,
  TEMPO_ORDER,
  canChooseTempo,
  isBlindTempoTurn,
  isTempoLockedByTwist,
  tempoDurationSec,
  canDisarm,
  playerDisplayName,
  teamDisplayName,
} from '@/game';
import { useFinalTurnChip } from '@/hooks/use-final-twist';
import type { FinalTwistId, ActivePrank, GameMode, Player, Team, Tempo } from '@/game';
import { usePrankCard } from '@/hooks/use-prank-card';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useTimer } from '@/hooks/use-timer';
import { glueLastWord } from '@/i18n/glue-last-word';

/**
 * testID карточек темпа — по таблице SCENARIOS.md. Записаны явно, а не выведены
 * из идентификатора: приводить регистр в коде проект не делает нигде.
 */
const TEMPO_TEST_IDS: Record<Tempo, string> = {
  NORMAL: 'explainer.tempo-normal',
  FAST: 'explainer.tempo-fast',
  LIGHTNING: 'explainer.tempo-lightning',
};

type ExplainerStepProps = {
  /** §6: телефон у объясняющей команды, у конкретного игрока. */
  explainingTeam: Team;
  explainer: Player | null;
  /** Кто ставил мины — контекст, который возвращается после сворачивания. */
  miningTeam: Team;
  round: number;
  /** §10 п.6: подвох партии — для чипа правил финального хода. */
  finalTwist: FinalTwistId | null;
  /** §5, §9: раскрытие и цена разминирования — свойства режима (правила 1.25). */
  gameMode: GameMode;
  targetWord: string;
  /** §6: объясняющий видит число живых мин, но не сами мины. */
  bombWordCount: number;
  activePrank: ActivePrank | null;
  /** §6: выбранный темп; null — ещё не выбирали, по умолчанию показан обычный. */
  tempo: Tempo | null;
  /** Баланс объясняющей команды: на экране не показан (§6), но решает, доступно ли разминирование. */
  balance: number;
  /** §6 экран 2: номер снятой мины (с 1); null — ещё не разминировали. Слово не приходит — правила 1.18. */
  disarmedBombNumber: number | null;
  isRevealed: boolean;
  /** Момент истечения таймера подготовки; null — шторка ещё закрыта. */
  deadlineAt: number | null;
  /** Отметка паузы партии: пока она есть, таймер стоит (правила 1.23). */
  pausedAt: number | null;
  /** Первое касание карточки: раскрывает слово и запускает таймер (§6). */
  onReveal: () => void;
  /** EXPL-03: выбор темпа; таймером не ограничен (правила 1.13). */
  onChooseTempo: (tempo: Tempo) => void;
  /** EXPL-05: снять мину с индексом `index` (номер − 1) за очко; одно за ход. */
  onDisarm: (index: number) => void;
  onReady: () => void;
  onQuit: () => void;
};

/**
 * Состояние `EXPLAINER_SETUP` автомата §15 (§6 экран 2): слово под плёнкой
 * с таймером, выбор темпа (с раунда 2) и разминирование по выбору (с раунда 4,
 * правила 1.18). Выбранная, но ещё не снятая мина — состояние экрана, а не
 * хода: до нажатия кнопки она ничего не значит для правил.
 */
export const ExplainerStep: FC<ExplainerStepProps> = ({
  explainingTeam,
  explainer,
  miningTeam,
  round,
  finalTwist,
  gameMode,
  targetWord,
  bombWordCount,
  activePrank,
  tempo,
  balance,
  disarmedBombNumber,
  isRevealed,
  deadlineAt,
  pausedAt,
  onReveal,
  onChooseTempo,
  onDisarm,
  onReady,
  onQuit,
}) => {
  const { t } = useTranslation('explainer');
  const { t: tShop } = useTranslation('shop');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();
  const prankCard = usePrankCard(activePrank, t('prankLabel'));
  const [selectedMineIndex, setSelectedMineIndex] = useState<number | null>(null);

  // Колбэка истечения здесь нет: с версии правил 1.13 ноль таймера не уводит
  // ход дальше, а только запирает слово — это вопрос к состоянию, а не событие.
  const { remainingSec, isExpired } = useTimer({ deadlineAt, frozenAt: pausedAt });

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);

  // До раскрытия полоса стоит полной и неподвижной: таймер ещё не начался,
  // но место под него занято — иначе экран прыгал бы в момент касания.
  const totalSec = GameConfig.explainerSetupDurationSec;
  // Подсказка — только до касания: пока слово открыто, строки нет (за 10 секунд
  // читать надо слово), а «время вышло» с правил 1.40 написано на самой карточке.
  const hint = isRevealed ? null : t('hintClosed');
  // §6: до выбора показан обычный темп — он же и сыграет, если так и не выбрать.
  const selectedTempo = tempo ?? 'NORMAL';
  // Состояние кнопки спрашивается у правил (§9), а не считается здесь: цена,
  // раунд и «одно за ход» живут в одном месте.
  const disarmBlocked = canDisarm({
    balance,
    round,
    gameMode,
    hasDisarmed: disarmedBombNumber !== null,
    bombCount: bombWordCount,
    finalTwist,
    isRevealed,
  });
  const modeRule = GameConfig.modes[gameMode];
  // Правила 1.39: до раскрытия слова разминирования на экране нет вовсе —
  // экран зовёт к одному действию, «коснись карточки».
  const isDisarmRound = round >= modeRule.unlocksAtRound.disarm;
  const isDisarmShown = isDisarmRound && disarmBlocked !== 'NOT_REVEALED';
  const disarmPrice = tShop('points', { count: modeRule.disarmPrice });
  // Правила 1.41: монета баланса — только где разминирование стоит очков. Число
  // на ней — баланс на сейчас: после снятия очки списаны сразу (§8).
  const isBalanceShown = isDisarmRound && modeRule.disarmPrice > 0;

  // Подпись кнопки несёт либо причину, либо действие — строки под ней нет
  // (DESIGN.md «Неактивная кнопка объясняет себя своей же подписью»).
  // Без выбора кнопка сама говорит, что делать; цена появляется с выбранной миной.
  const isFree = modeRule.disarmPrice === 0;
  const disarmButtonLabel =
    disarmedBombNumber !== null
      ? t('disarm.removed', { number: disarmedBombNumber })
      : disarmBlocked === 'NOT_ENOUGH_POINTS'
        ? t('disarm.notEnough', { price: disarmPrice })
        : selectedMineIndex === null
          ? t('disarm.idle')
          : isFree
            ? t('disarm.buttonFree', { number: selectedMineIndex + 1 })
            : t('disarm.button', { number: selectedMineIndex + 1, price: disarmPrice });

  // Уже снятая мина — та же кнопка, неактивная (`canDisarm` отвечает
  // `ALREADY_DISARMED`) с подписью «деактивирована»: бейджа нет (правила 1.41).
  const disarmContent: DisarmPanelContent =
    // §10 п.6 (правила 1.32): подвох закрывает разминирование — причина вместо плиток.
    disarmBlocked === 'TWIST_NO_DISARM'
      ? { kind: 'unavailable', text: t('disarm.twist'), testID: 'explainer.disarm-twist' }
      : disarmBlocked === 'NOTHING_TO_DISARM'
        ? { kind: 'unavailable', text: t('disarm.empty'), testID: 'explainer.disarm-empty' }
        : disarmBlocked === 'LAST_BOMB'
          ? { kind: 'unavailable', text: t('disarm.last'), testID: 'explainer.disarm-last' }
          : {
              kind: 'button',
              buttonLabel: disarmButtonLabel,
              isButtonDisabled: disarmBlocked !== null || selectedMineIndex === null,
              onDisarm: () => {
                if (selectedMineIndex !== null) onDisarm(selectedMineIndex);
              },
            };

  // Правила 1.39: мины вокруг слова. Выбирают прямо на них — только когда
  // разминирование на экране и правила его разрешают (`canDisarm` пуст).
  const isMineSelectable = isDisarmShown && disarmBlocked === null;
  const ringMines: readonly RingMineOption[] = Array.from({ length: bombWordCount }, (_, index) => {
    // Номер — индекс + 1: мины идут по порядку вписанных полей (MINE-09).
    const number = index + 1;
    const state: RingMineState =
      number === disarmedBombNumber
        ? 'disarmed'
        : !isRevealed
          ? 'asleep'
          : index === selectedMineIndex
            ? 'selected'
            : 'armed';

    return {
      state,
      isSelectable: isMineSelectable,
      accessibilityLabel: t('disarm.mine', { number }),
      testID: `explainer.mine-${number}`,
      onPress: () => setSelectedMineIndex(index),
    };
  });

  const finalChip = useFinalTurnChip(round, finalTwist);
  const isBlindTempo = isBlindTempoTurn(round, finalTwist);
  const isTempoLocked = isTempoLockedByTwist(round, finalTwist, isRevealed);

  return (
    <>
      <ExplainerScreen
        disarm={isDisarmShown ? { content: disarmContent } : null}
        finalChip={finalChip}
        prank={prankCard}
        explainerLabel={
          explainerName === null
            ? t('explainsTeam')
            : t('explains', { player: glueLastWord(explainerName) })
        }
        hint={hint}
        wordLockedLabel={t('wordLocked')}
        isDisarmRound={isDisarmRound}
        isRevealed={isRevealed}
        isTimeUp={isExpired}
        balance={
          isBalanceShown
            ? {
                points: balance,
                unitLabel: tShop('walletUnit'),
                accessibilityLabel: tShop('walletA11y', { count: balance }),
              }
            : null
        }
        mines={ringMines}
        minedByLabel={t('minedBy', { team: teamDisplayName(teamNames, miningTeam) })}
        quitLabel={tQuit('confirm')}
        readyLabel={t('ready')}
        roundLabel={t('roundLabel', { round })}
        secretLabel={t('secret')}
        targetWord={targetWord}
        tempo={
          canChooseTempo(round, gameMode)
            ? {
                label: t('tempo.label'),
                // §10 п.6: под «Темпом вслепую» строка сперва торопит выбрать,
                // потом называет замок — причина стоит над рядом карточек.
                note: !isBlindTempo
                  ? t('tempo.note')
                  : isTempoLocked
                    ? t('tempo.blindLocked')
                    : t('tempo.blindNote'),
                options: TEMPO_ORDER.map((id) => ({
                  testID: TEMPO_TEST_IDS[id],
                  title: t(`tempo.options.${id}`),
                  durationLabel: t('tempo.duration', {
                    // «Полвремени» (§10 п.6): подпись та же, что у дедлайна хода.
                    seconds: tempoDurationSec(id, round, finalTwist),
                  }),
                  // ×1 ничего не прибавляет — подпись сообщала бы пустое.
                  multiplierLabel:
                    GameConfig.tempo[id].wordMultiplier === 1
                      ? null
                      : t('tempo.multiplier', { value: GameConfig.tempo[id].wordMultiplier }),
                  isSelected: id === selectedTempo,
                  isDisabled: isTempoLocked,
                  onPress: () => onChooseTempo(id),
                })),
              }
            : null
        }
        timer={{ remainingSec: deadlineAt === null ? totalSec : remainingSec, totalSec }}
        onQuit={onQuit}
        onReady={onReady}
        onReveal={onReveal}
      />
    </>
  );
};
