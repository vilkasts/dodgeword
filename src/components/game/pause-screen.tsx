import type { FC } from 'react';
import { Text, View } from 'react-native';

import { VersusScoreCard } from '@/components/game/versus-score-card';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { MascotCat } from '@/components/ui/mascot-cat';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';

type PauseScreenProps = {
  /** «РАУНД 3». */
  roundLabel: string;
  title: string;
  /** Счёт партии — та же карточка, что на входе в финал и в итоге партии. */
  score: { firstName: string; secondName: string; value: string };
  /** Кому отдать телефон: «Телефон берёт команда «Хитрые Совы»». */
  phoneLine: string;
  note: string;
  resumeLabel: string;
  backLabel: string;
  onResume: () => void;
  onBack: () => void;
};

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 150;

/**
 * Экран паузы (§14, правила 1.23, PAUSE-01): между главным экраном и ходом.
 * Ни слова, ни мин здесь нет — только где остановились и кому дать телефон,
 * чтобы «Продолжаем» нажала команда, чей экран откроется следующим.
 */
export const PauseScreen: FC<PauseScreenProps> = ({
  roundLabel,
  title,
  score,
  phoneLine,
  note,
  resumeLabel,
  backLabel,
  onResume,
  onBack,
}) => (
  <Screen testID="pause">
    <View className="flex-1 gap-4">
      <ScreenHeader
        action={
          <BackButton accessibilityLabel={backLabel} testID="pause.btn-back" onPress={onBack} />
        }
        label={roundLabel}
        title={title}
        titleTestID="pause.title"
      />

      <View className="flex-1 items-center justify-center gap-5">
        <MascotCat emotion="sleeping" size={CAT_SIZE} />

        <View className="w-full gap-3">
          <VersusScoreCard
            firstName={score.firstName}
            secondName={score.secondName}
            testID="pause.score"
            value={score.value}
          />
          <Text className="text-center font-body-bold text-body-md text-ink" testID="pause.turn">
            {phoneLine}
          </Text>
        </View>

        <Text className="text-center font-body text-body-md text-cocoa">{note}</Text>
      </View>

      <Button label={resumeLabel} testID="pause.btn-resume" onPress={onResume} />
    </View>
  </Screen>
);
