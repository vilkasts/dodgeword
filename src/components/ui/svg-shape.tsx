import { Circle, Ellipse, Path, Rect } from 'react-native-svg';

/**
 * Фигура рисунка из превью (звери команд, кот-маскот): данные, а не разметка.
 * Их собирает скрипт из артефакта-превью — набирать пути глазами нельзя, это
 * опечатки, которые видно только на устройстве. Общий тип и общая отрисовка:
 * у зверей и у кота одинаковые правила, и две копии разъехались бы.
 */

/**
 * Свои обводка, толщина и пунктир — у фигур, которые отличаются от общих
 * настроек рисунка (обводка `ink` 2.5 на `Svg`): блики без обводки, тонкие
 * усы, белые штрихи, пунктирный хвост лемура.
 */
export type SvgShapeStyle = {
  fill?: string;
  /** 'none' — фигура без обводки (блик, румянец). */
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: readonly number[];
  strokeLinecap?: 'butt' | 'round' | 'square';
};

/** Одна фигура. Заливка есть не у всех: контуры остаются пустыми. */
export type SvgShape =
  | ({ kind: 'path'; d: string } & SvgShapeStyle)
  | ({ kind: 'circle'; cx: number; cy: number; r: number } & SvgShapeStyle)
  | ({
      kind: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      /** Поворот вокруг центра эллипса, в градусах. */
      rotation?: number;
    } & SvgShapeStyle)
  | ({
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      /** Поворот в градусах вокруг точки `origin` — как `rotate(a x y)` в превью. */
      rotation?: { angle: number; originX: number; originY: number };
    } & SvgShapeStyle);

const NO_FILL = 'none';

/**
 * Свойства фигуры поверх общих настроек рисунка. Не заданные не передаются
 * вовсе — тогда фигура наследует обводку от `Svg`, как в превью.
 */
const styleProps = (shape: SvgShapeStyle) => ({
  fill: shape.fill ?? NO_FILL,
  ...(shape.stroke !== undefined && { stroke: shape.stroke }),
  ...(shape.strokeWidth !== undefined && { strokeWidth: shape.strokeWidth }),
  ...(shape.strokeDasharray !== undefined && { strokeDasharray: [...shape.strokeDasharray] }),
  ...(shape.strokeLinecap !== undefined && { strokeLinecap: shape.strokeLinecap }),
});

export const renderSvgShape = (shape: SvgShape, index: number) => {
  if (shape.kind === 'circle') {
    return <Circle cx={shape.cx} cy={shape.cy} key={index} r={shape.r} {...styleProps(shape)} />;
  }

  if (shape.kind === 'ellipse') {
    return (
      <Ellipse
        cx={shape.cx}
        cy={shape.cy}
        key={index}
        {...(shape.rotation !== undefined && {
          rotation: shape.rotation,
          originX: shape.cx,
          originY: shape.cy,
        })}
        rx={shape.rx}
        ry={shape.ry}
        {...styleProps(shape)}
      />
    );
  }

  if (shape.kind === 'rect') {
    return (
      <Rect
        height={shape.height}
        key={index}
        {...(shape.rx !== undefined && { rx: shape.rx })}
        {...(shape.rotation !== undefined && {
          rotation: shape.rotation.angle,
          originX: shape.rotation.originX,
          originY: shape.rotation.originY,
        })}
        width={shape.width}
        x={shape.x}
        y={shape.y}
        {...styleProps(shape)}
      />
    );
  }

  return <Path d={shape.d} key={index} {...styleProps(shape)} />;
};
