import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BombIcon } from '@/components/ui/bomb-icon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { Stepper } from '@/components/ui/stepper';
import { TimerBar } from '@/components/ui/timer-bar';
import {
  CLASSIC_PACK,
  GameConfig,
  PLAYER_NAMES,
  TEAM_NAME_LISTS,
  createCurseDecks,
  createPlayers,
  spinDistinctTeamName,
  spinTeamName,
} from '@/game';
import { useTimer } from '@/hooks/use-timer';
import { random, useGameStore } from '@/store/game-store';

// Временная галерея примитивов (пункты 1.5–1.6) — сверять с бордом Style канваса.
// Настоящий главный экран по макету Main — пункт 5.1. Числа ниже — демо-данные
// галереи, а не правила игры (те живут в GameConfig, пункт 2.2).
const noop = () => {};
const DEMO_MIN_PLAYERS = 2;
const DEMO_MAX_PLAYERS = 8;
const DEMO_REMAINING_SEC = 18;
const DEMO_TOTAL_SEC = 30;
const DEMO_LIVE_SEC = 30;
const MS_IN_SECOND = 1000;

const Index = () => {
  const { t } = useTranslation('main');
  const [playerCount, setPlayerCount] = useState(DEMO_MIN_PLAYERS);
  const [bombWord, setBombWord] = useState('');
  const [deadlineAt, setDeadlineAt] = useState(() => Date.now() + DEMO_LIVE_SEC * MS_IN_SECOND);
  const [expiredCount, setExpiredCount] = useState(0);

  // Считаем срабатывания, чтобы проверить: колбэк истечения вызывается ровно раз.
  const onExpire = useCallback(() => setExpiredCount((count) => count + 1), []);
  const liveTimer = useTimer({ deadlineAt, onExpire });
  const restartTimer = useCallback(
    () => setDeadlineAt(Date.now() + DEMO_LIVE_SEC * MS_IN_SECOND),
    [],
  );

  // Временная проба хранения вечера (пункт 4.4.1). Уедет вместе с галереей,
  // когда появится настоящий главный экран по макету Main (пункт 5.1).
  const session = useGameStore((state) => state.session);
  const isRestored = useGameStore((state) => state.isRestored);
  const restore = useGameStore((state) => state.restore);
  const commit = useGameStore((state) => state.commit);
  const endSession = useGameStore((state) => state.endSession);

  useEffect(() => {
    void restore();
  }, [restore]);

  const startProbeSession = useCallback(() => {
    const decks = createCurseDecks(random);
    const firstName = spinTeamName(TEAM_NAME_LISTS, random);

    commit({
      teams: {
        FIRST: { id: 'FIRST', name: firstName, players: createPlayers(2, PLAYER_NAMES, random) },
        SECOND: {
          id: 'SECOND',
          name: spinDistinctTeamName(TEAM_NAME_LISTS, random, firstName),
          players: createPlayers(2, PLAYER_NAMES, random),
        },
      },
      gameMode: GameConfig.gameMode,
      wordPackId: CLASSIC_PACK.id,
      wins: { FIRST: 0, SECOND: 0 },
      curseDecks: decks,
      game: null,
    });
  }, [commit]);

  const sessionStatus = !isRestored
    ? 'Читаю снимок…'
    : session === null
      ? 'Вечера нет — снимок пуст'
      : `Вечер: ${session.teams.FIRST.name} ${session.wins.FIRST}:${session.wins.SECOND} ${session.teams.SECOND.name}`;

  return (
    <Screen isScrollable testID="gallery">
      <View className="gap-3">
        <Text className="font-display text-display-md text-ink">Dodgeword</Text>
        <Text className="font-body text-base text-cocoa">{t('tagline')}</Text>

        <Text className="font-body-extrabold text-label text-cocoa">КНОПКИ</Text>
        <Button label="Primary — главное действие" testID="gallery.btn-primary" onPress={noop} />
        <Button
          label="Success — «Угадали!»"
          testID="gallery.btn-success"
          variant="success"
          onPress={noop}
        />
        <Button
          label="Secondary"
          testID="gallery.btn-secondary"
          variant="secondary"
          onPress={noop}
        />
        <Button
          label="Пропустить — слово сгорает 🔥"
          testID="gallery.btn-ghost"
          variant="ghost"
          onPress={noop}
        />
        <Button label="Недоступно" isDisabled testID="gallery.btn-disabled" onPress={noop} />

        <Text className="font-body-extrabold text-label text-cocoa">ЧИПЫ</Text>
        <View className="flex-row flex-wrap gap-2">
          <Chip label="Чип" testID="gallery.chip-default" />
          <Chip label="Чип-акцент" testID="gallery.chip-accent" variant="accent" />
          <Chip label="+1" testID="gallery.chip-success" variant="success" />
          <Chip label="куплено ✓" testID="gallery.chip-dark" variant="dark" />
        </View>

        <Text className="font-body-extrabold text-label text-cocoa">ПОЛЯ, СЧЁТЧИК, ТАЙМЕР</Text>
        <Input
          placeholder="Ловушка"
          testID="gallery.input"
          value={bombWord}
          onChangeText={setBombWord}
        />
        <Input
          errorText="Совпадает с загаданным словом"
          testID="gallery.input-error"
          value="море"
          onChangeText={noop}
        />
        <Stepper
          max={DEMO_MAX_PLAYERS}
          min={DEMO_MIN_PLAYERS}
          testID="gallery.stepper"
          value={playerCount}
          onChange={setPlayerCount}
        />
        <TimerBar
          remainingSec={DEMO_REMAINING_SEC}
          testID="gallery.timer"
          totalSec={DEMO_TOTAL_SEC}
        />
        <Text className="font-body-extrabold text-label text-cocoa">
          ЖИВОЙ ТАЙМЕР (пункт 4.3) — сверните приложение и вернитесь
        </Text>
        <TimerBar
          remainingSec={liveTimer.remainingSec}
          testID="gallery.timer-live"
          totalSec={DEMO_LIVE_SEC}
        />
        <Text className="font-body text-base text-cocoa" testID="gallery.timer-live-status">
          {liveTimer.isExpired ? `Истёк, срабатываний: ${expiredCount}` : 'Идёт'}
        </Text>
        <Button
          label="Запустить заново на 30 с"
          testID="gallery.btn-timer-restart"
          variant="secondary"
          onPress={restartTimer}
        />
        <View className="flex-row items-center gap-2">
          <BombIcon />
          <Text className="font-body-extrabold text-body-lg text-ink">Иконка-бомба</Text>
        </View>

        <Text className="font-body-extrabold text-label text-cocoa">
          ХРАНЕНИЕ ВЕЧЕРА (пункт 4.4.1) — убейте приложение и откройте заново
        </Text>
        <Text className="font-body text-base text-cocoa" testID="gallery.session-status">
          {sessionStatus}
        </Text>
        <Button
          label="Начать пробный вечер"
          testID="gallery.btn-session-start"
          variant="secondary"
          onPress={startProbeSession}
        />
        <Button
          label="Новый вечер (сброс)"
          testID="gallery.btn-session-end"
          variant="ghost"
          onPress={endSession}
        />

        <Text className="font-body-extrabold text-label text-cocoa">КАРТОЧКИ</Text>
        <Card testID="gallery.card-default">
          <Text className="font-body text-base text-ink">Карточка-наклейка</Text>
        </Card>
        <Card testID="gallery.card-highlighted" tilt="right" variant="highlighted">
          <Text className="font-body-extrabold text-base text-ink">Выделенная, с поворотом</Text>
        </Card>
      </View>
    </Screen>
  );
};

export default Index;
