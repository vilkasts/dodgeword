import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

// iOS сообщает о клавиатуре заранее (`will`), Android — только по факту
// (`did`): «will»-событий у него нет вовсе.
const SHOW_EVENT = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const HIDE_EVENT = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

/**
 * Открыта ли экранная клавиатура.
 *
 * Нужен там, где закреплённый низ экрана мешает вводу: и iOS, и Android
 * поднимают прижатую к низу кнопку вместе с клавиатурой, отнимая высоту у
 * полей. Экран, который это знает, просто убирает кнопку на время набора.
 */
export const useKeyboardVisible = (): boolean => {
  const [isVisible, setVisible] = useState(false);

  useEffect(() => {
    const shown = Keyboard.addListener(SHOW_EVENT, () => setVisible(true));
    const hidden = Keyboard.addListener(HIDE_EVENT, () => setVisible(false));

    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return isVisible;
};
