import { Text, View } from 'react-native';

// Временная витрина шрифтов (пункт 1.2): показывает, что токены 1.1 и все
// четыре начертания доехали до экрана. Заглушка по макету — пункт 1.4.
const Index = () => (
  <View className="flex-1 items-center justify-center gap-2 bg-butter">
    <Text className="font-display text-display-lg text-ink">Dodgeword</Text>
    <Text className="font-display text-display-sm text-cocoa">Comfortaa 700 Bold</Text>
    <Text className="font-body text-base text-ink">Nunito 600 SemiBold</Text>
    <Text className="font-body-bold text-base text-ink">Nunito 700 Bold</Text>
    <Text className="font-body-extrabold text-base text-ink">Nunito 800 ExtraBold</Text>
  </View>
);

export default Index;
