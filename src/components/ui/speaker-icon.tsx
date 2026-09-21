import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type SpeakerIconProps = {
  /** Играет — из динамика идут волны; молчит — перечёркнут. */
  isPlaying: boolean;
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2.5;
/** Корпус: прямоугольник канала и раструб — один контур, как у прочих значков. */
const BODY = 'M3.5 9.5 H7 L12 5.5 V18.5 L7 14.5 H3.5 Z';
/** Две дуги справа: ближняя короче дальней — так читается «звук идёт». */
const NEAR_WAVE = 'M15.4 9.6 C 16.7 11.1, 16.7 12.9, 15.4 14.4';
const FAR_WAVE = 'M18 7.4 C 20.2 10, 20.2 14, 18 16.6';
/** Косая черта поверх раструба — «звука нет». */
const SLASH = 'M15.5 9.5 L20.5 14.5';
const SLASH_BACK = 'M20.5 9.5 L15.5 14.5';

/**
 * Динамик кнопки прикрытия (§6 экран 1): с волнами, когда музыка играет, и
 * перечёркнутый, когда молчит.
 *
 * Перечёркивание набрано **чернильным**, а не томатным: томатный в этой
 * палитре значит опасность и запрет (DESIGN.md), а выключенная музыка — просто
 * состояние, которое игрок сам и выбрал.
 */
export const SpeakerIcon: FC<SpeakerIconProps> = ({ isPlaying, size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Path d={BODY} />
    {isPlaying ? (
      <>
        <Path d={NEAR_WAVE} />
        <Path d={FAR_WAVE} />
      </>
    ) : (
      <>
        <Path d={SLASH} />
        <Path d={SLASH_BACK} />
      </>
    )}
  </Svg>
);
