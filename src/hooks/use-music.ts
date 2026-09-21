import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import elevator from '@/assets/music/elevator.m4a';
import entertainer from '@/assets/music/entertainer.m4a';
import monkeys from '@/assets/music/monkeys.m4a';

/**
 * Очередь мелодий. Порядок постоянный: сначала лифтовая — она и есть обещание
 * кнопки, остальные две достаются тем, кто нажал ещё раз.
 */
const TRACKS: readonly number[] = [elevator, monkeys, entertainer];

/**
 * Очередь живёт в модуле, а не в состоянии экрана: экран ловушек исчезает после
 * каждого хода, и с состоянием компонента партия слушала бы одну мелодию весь
 * вечер.
 */
let nextTrackIndex = 0;

/**
 * Зацикливание в `expo-audio` задаётся присваиванием, и делать это надо **до**
 * того, как плеер попадёт в ссылку: React Compiler запрещает менять значение,
 * которое уже участвует в эффекте, — а эффект освобождает этот самый плеер.
 */
const createLoopingPlayer = (): AudioPlayer => {
  const player = createAudioPlayer();

  player.loop = true;

  return player;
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
 * Плеер создаётся по первому нажатию и живёт в ссылке, а не приходит из
 * `useAudioPlayer`: зацикливание задаётся присваиванием `player.loop`, а менять
 * то, что вернул чужой хук, React Compiler запрещает — и правильно делает.
 *
 * Тишина при уходе с экрана обеспечена **дважды**, и это не перестраховка.
 * Экран зовёт `stop()` сам, когда игрок нажал «Мины готовы» или бросил партию:
 * так звук обрывается в тот же кадр, а не когда React доберётся до размонтажа.
 * Размонтаж всё равно глушит и освобождает плеер — этим закрыты пути, на
 * которых кнопку никто не нажимал: истёкший таймер `HARDCORE`, уход назад,
 * перерисовка хаба. Музыка не должна пережить экран ни одним из них.
 *
 * Общий выключатель звука из настроек (пункт 9.1) появится здесь же: экран
 * зовёт хук, а не `expo-audio`, и не заметит появления выключателя.
 */
export const useMusic = (): Music => {
  const playerRef = useRef<AudioPlayer | null>(null);
  const [isPlaying, setPlaying] = useState(false);

  useEffect(
    () => () => {
      // Сначала пауза, потом освобождение: `remove()` отдаёт нативный объект,
      // но останавливать воспроизведение не обещает.
      playerRef.current?.pause();
      playerRef.current?.remove();
      playerRef.current = null;
    },
    [],
  );

  const stop = useCallback((): void => {
    playerRef.current?.pause();
    setPlaying(false);
  }, []);

  const toggle = useCallback((): void => {
    if (isPlaying) {
      playerRef.current?.pause();
      setPlaying(false);

      return;
    }

    // Просим систему играть и при выключенном звонке: кнопку нажимают ровно
    // затем, чтобы музыку было слышно.
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(
      () => undefined,
    );

    const track = TRACKS[nextTrackIndex % TRACKS.length] ?? null;

    nextTrackIndex += 1;

    const player = playerRef.current ?? createLoopingPlayer();

    playerRef.current = player;
    player.replace(track);
    player.play();
    setPlaying(true);
  }, [isPlaying]);

  return useMemo(() => ({ isPlaying, toggle, stop }), [isPlaying, toggle, stop]);
};
