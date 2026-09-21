import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useMemo, useState } from 'react';

import elevator from '@/assets/music/elevator.m4a';
import entertainer from '@/assets/music/entertainer.m4a';
import monkeys from '@/assets/music/monkeys.m4a';

/**
 * Очередь мелодий. Порядок постоянный: сначала лифтовая — она и есть обещание
 * кнопки, остальные две достаются тем, кто нажал ещё раз.
 */
const TRACKS: readonly number[] = [elevator, monkeys, entertainer];

/**
 * Плеер и очередь живут в модуле, а не в состоянии экрана. Причин две: экран
 * ловушек исчезает после каждого хода, и с состоянием компонента партия
 * слушала бы одну мелодию весь вечер; а выход из партии подтверждают в
 * маршруте, и заглушить звук оттуда можно только дотянувшись до плеера.
 *
 * Музыка в приложении одна, поэтому единственный экземпляр — не упрощение,
 * а точное описание: двух фонов одновременно не бывает.
 */
let player: AudioPlayer | null = null;
let nextTrackIndex = 0;

/**
 * Зацикливание в `expo-audio` задаётся присваиванием, и делать это надо **до**
 * того, как плеер попадёт куда-либо ещё: React Compiler запрещает менять
 * значение, которое уже участвует в эффекте, — а эффект освобождает плеер.
 */
const createLoopingPlayer = (): AudioPlayer => {
  const created = createAudioPlayer();

  created.loop = true;

  return created;
};

/** Тишина немедленно. Зовут и экран, и маршрут — при выходе из партии. */
export const silenceMusic = (): void => {
  player?.pause();
};

type Music = {
  isPlaying: boolean;
  /** Играет — заглушить; молчит — включить следующую по кругу. */
  toggle: () => void;
  /** Тишина немедленно: экран уходит, музыке за ним нельзя. */
  stop: () => void;
};

/**
 * Музыка прикрытия (пункт плана 6.4.8): фон, под который ловушечная команда
 * обсуждает мины вслух, не выдавая их соседям по столу.
 *
 * Тишина при уходе с экрана обеспечена **дважды**, и это не перестраховка.
 * Экран зовёт `stop()` сам, когда игрок нажал «Мины готовы», а маршрут —
 * `silenceMusic()`, когда партию бросили: так звук обрывается в тот же кадр,
 * а не когда React доберётся до размонтажа. Размонтаж всё равно глушит и
 * освобождает плеер — этим закрыты пути, на которых кнопку никто не нажимал:
 * истёкший таймер `HARDCORE`, жест от края, перерисовка хаба.
 *
 * Общий выключатель звука из настроек (пункт 9.1) появится здесь же: экран
 * зовёт хук, а не `expo-audio`, и не заметит появления выключателя.
 */
export const useMusic = (): Music => {
  const [isPlaying, setPlaying] = useState(false);

  useEffect(
    () => () => {
      // Сначала пауза, потом освобождение: `remove()` отдаёт нативный объект,
      // но останавливать воспроизведение не обещает.
      silenceMusic();
      player?.remove();
      player = null;
    },
    [],
  );

  const stop = useCallback((): void => {
    silenceMusic();
    setPlaying(false);
  }, []);

  const toggle = useCallback((): void => {
    if (isPlaying) {
      stop();

      return;
    }

    // Просим систему играть и при выключенном звонке: кнопку нажимают ровно
    // затем, чтобы музыку было слышно.
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(
      () => undefined,
    );

    const track = TRACKS[nextTrackIndex % TRACKS.length] ?? null;

    nextTrackIndex += 1;
    player = player ?? createLoopingPlayer();
    player.replace(track);
    player.play();
    setPlaying(true);
  }, [isPlaying, stop]);

  return useMemo(() => ({ isPlaying, toggle, stop }), [isPlaying, toggle, stop]);
};
