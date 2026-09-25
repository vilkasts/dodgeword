import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

import { VersusScoreCard } from '@/components/game/versus-score-card';
import { Button } from '@/components/ui/button';
import { MascotCat } from '@/components/ui/mascot-cat';
import { Screen } from '@/components/ui/screen';

type GameEndScreenProps = {
  /** «ИТОГ ПАРТИИ». */
  label: string;
  /** «Грозные Киты победили!» или «Победила дружба!». */
  headline: string;
  /** Подзаголовок: чем кончилось — «после блица», «дружба — +1 обеим». */
  note: string;
  /** Счёт партии: названия по краям, цифры посередине — как на входе в финал. */
  score: { firstName: string; secondName: string; value: string };
  /** Счёт вечера — карточка главного экрана, та же. */
  eveningScore: ReactNode;
  /** Звания вечера (EVENING-03); null — ни одно не присуждено. */
  titles: ReactNode;
  nextGameLabel: string;
  homeLabel: string;
  onNextGame: () => void;
  onHome: () => void;
};

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 140;

/**
 * Конец партии (§14, FINAL-07, BLITZ-06): кто победил или «Победила дружба»,
 * счёт партии и вечера, звания вечера (EVENING-03), «Ещё партию» в том же вечере или на главный — вечер
 * при этом сохранён, счёт виден там (LAUNCH-02). Кот с колпаком — праздник
 * он приберегал для победы в партии (DESIGN.md).
 */
export const GameEndScreen: FC<GameEndScreenProps> = ({
  label,
  headline,
  note,
  score,
  eveningScore,
  titles,
  nextGameLabel,
  homeLabel,
  onNextGame,
  onHome,
}) => (
  <Screen isScrollable testID="game-end">
    <View className="flex-1 gap-5">
      <View className="items-center gap-2">
        <Text className="font-body-extrabold text-label text-cocoa">{label}</Text>
        <MascotCat emotion="party" size={CAT_SIZE} />
        <Text
          className="text-center font-display text-display-md text-ink"
          testID="game-end.headline"
        >
          {headline}
        </Text>
        <Text className="text-center font-body text-body-md text-cocoa">{note}</Text>
      </View>

      <VersusScoreCard
        firstName={score.firstName}
        secondName={score.secondName}
        testID="game-end.score"
        value={score.value}
      />

      {eveningScore}

      {titles}

      <View className="flex-1" />

      <View className="gap-3">
        <Button label={nextGameLabel} testID="game-end.btn-next-game" onPress={onNextGame} />
        <Button label={homeLabel} testID="game-end.btn-home" variant="secondary" onPress={onHome} />
      </View>
    </View>
  </Screen>
);
