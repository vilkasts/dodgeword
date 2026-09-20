const fs = require('node:fs');
const path = require('node:path');

const { AndroidConfig, withDangerousMod, withStringsXml } = require('expo/config-plugins');

/**
 * Подпись под иконкой по языкам для Android.
 *
 * `expo.locales` в app.json покрывает только iOS: там локализованный
 * `CFBundleDisplayName` раскладывается по `*.lproj`. У Android имя берётся из
 * ресурса `app_name`, а переводы лежат в `values-<lang>/strings.xml` — этого
 * Expo не делает, поэтому файл пишется здесь.
 *
 * Плагин — `.js` и вне `src/`: его загружает prebuild обычным `require`,
 * TypeScript туда не доезжает (та же причина, что у babel/metro-конфигов).
 */

const DEFAULT_NAME = 'Dodgeword!';
const LOCALIZED_NAMES = { ru: 'Было близко!' };
const APP_NAME_KEY = 'app_name';

/** Имя по умолчанию — английское: его видят все, кому не подошёл ни один перевод. */
const withDefaultName = (config) =>
  withStringsXml(config, (modConfig) => {
    modConfig.modResults = AndroidConfig.Strings.setStringItem(
      [{ _: DEFAULT_NAME, $: { name: APP_NAME_KEY, translatable: 'false' } }],
      modConfig.modResults,
    );

    return modConfig;
  });

const stringsXml = (name) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <string name="${APP_NAME_KEY}">${name}</string>\n</resources>\n`;

const withTranslatedNames = (config) =>
  withDangerousMod(config, [
    'android',
    (modConfig) => {
      const resPath = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
      );

      for (const [language, name] of Object.entries(LOCALIZED_NAMES)) {
        const dir = path.join(resPath, `values-${language}`);

        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'strings.xml'), stringsXml(name), 'utf8');
      }

      return modConfig;
    },
  ]);

module.exports = (config) => withTranslatedNames(withDefaultName(config));
