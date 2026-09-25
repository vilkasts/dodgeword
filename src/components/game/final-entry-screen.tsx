import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

import { AnimalIcon } from '@/components/ui/animal-icon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CloseButton } from '@/components/ui/close-button';
import { CrossedSwords } from '@/components/ui/crossed-swords';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';

/**
 * Строка правил раунда: метка слева и сама мысль. Метка — узел, а не строка:
 * у «без жестов» это значок «Рук за спиной», у числа мин — мина, у цен — «×2».
 */
export type FinalRule = { key: string; mark: ReactNode; text: string };

/**
 * Счёт партии: названия полностью — по краям, цифры — посередине; звери
 * команд (`nounId`) стоят под своими названиями.
 */
export type FinalScore = {
  firstName: string;
  secondName: string;
  firstAnimalId: string;
  secondAnimalId: string;
  value: string;
};

type FinalEntryScreenProps = {
  /** «ПОСЛЕДНИЙ РАУНД» — не номер: финал говорит о себе словами. */
  roundLabel: string;
  title: string;
  quitLabel: string;
  score: FinalScore;
  rules: readonly FinalRule[];
  /** Ярлык над подвохом: «ПОДВОХ ФИНАЛА». */
  twistLabel: string;
  twistName: string;
  twistDescription: string;
  startLabel: string;
  onStart: () => void;
  onQuit: () => void;
};

/**
 * Зверь команды под её названием. 96 — предел: ряд идёт внутри поля карточки
 * (390 − 2×24 экрана − 2×20 карточки = 302), мечи берут 96, на зверя остаётся
 * колонка (302 − 96) / 2 = 103.
 */
const ANIMAL_SIZE = 96;

/**
 * Вход в финал (§10 п.1, правила 1.30–1.31, FINAL-01/08): счёт, правила раунда
 * и вытянутый подвох на одном экране; кнопка «Ходят «…»» — первый ход финала. Порядок
 * ходов тот же, что во всех раундах, выбирать нечего; баннера следом нет.
 */
export const FinalEntryScreen: FC<FinalEntryScreenProps> = ({
  roundLabel,
  title,
  quitLabel,
  score,
  rules,
  twistLabel,
  twistName,
  twistDescription,
  startLabel,
  onStart,
  onQuit,
}) => (
  <Screen isScrollable testID="final">
    <View className="flex-1 gap-4">
      <ScreenHeader
        action={
          <CloseButton accessibilityLabel={quitLabel} testID="final.btn-quit" onPress={onQuit} />
        }
        label={roundLabel}
        title={title}
        titleTestID="final.title"
      />

      {/* Счёт — раскладка исходного борда Final (названия по краям, крупные
          цифры посередине) на оранжевой наклонной карточке, как счёт на экране
          паузы (решено с пользователем 2026-09-25). Наклон — постоянный класс
          Card, после монтирования не меняется. Названия полные (DESIGN.md) и
          переносятся в две строки узкой колонкой — резать строку по пробелу в
          коде нельзя: порядок слов задаёт шаблон языка (ARCHITECTURE §3.1). */}
      <Card testID="final.score" tilt="right" variant="accent">
        <View className="flex-row items-center gap-4">
          <Text
            className="flex-1 text-center font-body-extrabold text-body-lg text-ink"
            numberOfLines={2}
          >
            {score.firstName}
          </Text>
          <Text className="font-display text-display-lg text-ink">{score.value}</Text>
          <Text
            className="flex-1 text-center font-body-extrabold text-body-lg text-ink"
            numberOfLines={2}
          >
            {score.secondName}
          </Text>
        </View>
      </Card>

      {/* Противостояние, а не кот: звери команд — каждый под своим названием,
          между ними скрещённые мечи, как на экране «Соперники» (SETUP-11).
          Колонки те же, что в карточке выше (flex-1 по краям), поэтому зверь
          стоит ровно под своей командой. По вертикали звери выровнены по
          чернилам (`isInkCentered`), иначе лиса стояла бы выше лемура. Счёт сверху — его читают первым
          (решено с пользователем 2026-09-25). */}
      <View className="flex-row items-center px-5">
        <View className="flex-1 items-center">
          <AnimalIcon
            animalId={score.firstAnimalId}
            isInkCentered
            size={ANIMAL_SIZE}
            testID="final.animal-first"
          />
        </View>
        <CrossedSwords />
        <View className="flex-1 items-center">
          <AnimalIcon
            animalId={score.secondAnimalId}
            isInkCentered
            size={ANIMAL_SIZE}
            testID="final.animal-second"
          />
        </View>
      </View>

      <View className="gap-2">
        {rules.map((rule) => (
          <View
            className="flex-row items-center gap-3 rounded-btn-sm border-2 border-ink bg-card px-3.5 py-2.5"
            key={rule.key}
          >
            <View className="w-8 items-center">{rule.mark}</View>
            <Text className="flex-1 font-body-bold text-body-md text-ink">{rule.text}</Text>
          </View>
        ))}

        {/* Подвох — на подложке опасности: он и есть самое злое в раунде. */}
        <View
          className="gap-1 rounded-btn-sm border-2 border-ink bg-blast px-3.5 py-3"
          testID="final.twist"
        >
          <Text className="font-body-extrabold text-label text-tomato-deep">{twistLabel}</Text>
          <Text className="font-display text-display-sm text-ink">{twistName}</Text>
          <Text className="font-body text-body-md text-ink">{twistDescription}</Text>
        </View>
      </View>

      {/* Распорка: на коротком экране кнопка у нижнего края, на длинном — следом. */}
      <View className="flex-1" />

      <Button label={startLabel} testID="final.btn-start" onPress={onStart} />
    </View>
  </Screen>
);
