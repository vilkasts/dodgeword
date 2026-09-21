import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { ExplainerScreen } from '@/components/game/explainer-screen';
import {
  GameConfig,
  TEMPO_ORDER,
  canChooseTempo,
  canDisarm,
  playerDisplayName,
  teamDisplayName,
} from '@/game';
import type { ActiveCurse, Player, Team, Tempo } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useTimer } from '@/hooks/use-timer';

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
  trappingTeam: Team;
  round: number;
  targetWord: string;
  /** §6: объясняющий видит число ловушек, но не сами ловушки. */
  bombWordCount: number;
  activeCurse: ActiveCurse | null;
  /** §6: выбранный темп; null — ещё не выбирали, по умолчанию показан обычный. */
  tempo: Tempo | null;
  /** Баланс объясняющей команды: на экране не показан (§6), но решает, доступно ли разминирование. */
  balance: number;
  /** §6 экран 2: снятая мина; null — ещё не разминировали. */
  disarmedBombWord: string | null;
  isRevealed: boolean;
  /** Момент истечения таймера подготовки; null — шторка ещё закрыта. */
  deadlineAt: number | null;
  /** Первое касание карточки: раскрывает слово и запускает таймер (§6). */
  onReveal: () => void;
  /** EXPL-03: выбор темпа; таймером не ограничен (правила 1.13). */
  onChooseTempo: (tempo: Tempo) => void;
  /** EXPL-05: снять одну случайную мину за очко; одно за ход. */
  onDisarm: () => void;
  onReady: () => void;
  onQuit: () => void;
};

/**
 * Состояние `EXPLAINER_SETUP` автомата §15 (§6 экран 2).
 *
 * Выбор темпа и разминирование — следующий подпункт плана (6.5.2); здесь
 * только то, что объясняющий видит и чем ограничен по времени.
 */
export const ExplainerStep: FC<ExplainerStepProps> = ({
  explainingTeam,
  explainer,
  trappingTeam,
  round,
  targetWord,
  bombWordCount,
  activeCurse,
  tempo,
  balance,
  disarmedBombWord,
  isRevealed,
  deadlineAt,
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

  // Колбэка истечения здесь нет: с версии правил 1.13 ноль таймера не уводит
  // ход дальше, а только запирает слово — это вопрос к состоянию, а не событие.
  const { remainingSec, isExpired } = useTimer({ deadlineAt });

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);

  // До раскрытия полоса стоит полной и неподвижной: таймер ещё не начался,
  // но место под него занято — иначе экран прыгал бы в момент касания.
  const totalSec = GameConfig.explainerSetupDurationSec;
  const hintKey = isExpired ? 'hintLocked' : isRevealed ? 'hintOpen' : 'hintClosed';
  // §6: до выбора показан обычный темп — он же и сыграет, если так и не выбрать.
  const selectedTempo = tempo ?? 'NORMAL';
  // Состояние кнопки спрашивается у правил (§9), а не считается здесь: цена,
  // раунд и «одно за ход» живут в одном месте.
  const disarmBlocked = canDisarm({ balance, round, hasDisarmed: disarmedBombWord !== null });
  const isDisarmUnlocked = round >= GameConfig.unlocksAtRound.disarm;

  return (
    <>
      <ExplainerScreen
        disarm={
          isDisarmUnlocked
            ? {
                label: t('disarm.label'),
                note: t('disarm.note'),
                buttonLabel: t('disarm.button', {
                  price: tShop('points', { count: GameConfig.disarmPrice }),
                }),
                isDisabled: disarmBlocked !== null,
                removedLabel:
                  disarmedBombWord === null
                    ? null
                    : t('disarm.removed', { word: disarmedBombWord }),
                onPress: onDisarm,
              }
            : null
        }
        curse={
          activeCurse === null
            ? null
            : {
                label: t('curseLabel'),
                name: tShop(`curses.${activeCurse.curse.id}.name`),
                description: tShop(`curses.${activeCurse.curse.id}.description`),
              }
        }
        explainerLabel={
          explainerName === null ? t('explainsTeam') : t('explains', { player: explainerName })
        }
        hint={t(hintKey)}
        isRevealed={isRevealed}
        isTimeUp={isExpired}
        minedByLabel={t('minedBy', { team: teamDisplayName(teamNames, trappingTeam) })}
        quitLabel={tQuit('confirm')}
        readyLabel={t('ready')}
        roundLabel={t('roundLabel', { round })}
        secretLabel={t('secret')}
        targetWord={targetWord}
        tempo={
          canChooseTempo(round)
            ? {
                label: t('tempo.label'),
                note: t('tempo.note'),
                options: TEMPO_ORDER.map((id) => ({
                  id,
                  testID: TEMPO_TEST_IDS[id],
                  title: t(`tempo.options.${id}`),
                  durationLabel: t('tempo.duration', {
                    seconds: GameConfig.tempo[id].durationSec,
                  }),
                  // ×1 ничего не прибавляет — подпись сообщала бы пустое.
                  multiplierLabel:
                    GameConfig.tempo[id].wordMultiplier === 1
                      ? null
                      : t('tempo.multiplier', { value: GameConfig.tempo[id].wordMultiplier }),
                  isSelected: id === selectedTempo,
                })),
                onSelect: (id) => onChooseTempo(id as Tempo),
              }
            : null
        }
        timer={{ remainingSec: deadlineAt === null ? totalSec : remainingSec, totalSec }}
        trapCountLabel={t('trapCount', { count: bombWordCount })}
        onQuit={onQuit}
        onReady={onReady}
        onReveal={onReveal}
      />
    </>
  );
};
