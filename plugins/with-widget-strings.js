// Translates the widget's name and description in the Android widget picker (English by default, French).
// react-native-android-widget writes the label as given, so app.json points the label and description to the resources written here.
// It also copies the English widget preview (previewImage) to drawable/; the French one goes to drawable-fr/ here.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const STRINGS = {
  values: { label: 'Next maintenance', description: 'Next maintenance item of each vehicle. Tap a vehicle to open it.' },
  'values-fr': {
    label: 'Prochain entretien',
    description: 'Prochain entretien de chaque véhicule. Touchez un véhicule pour l’ouvrir.',
  },
};

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'");

module.exports = function withWidgetStrings(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const res = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res');
      for (const [dir, s] of Object.entries(STRINGS)) {
        fs.mkdirSync(path.join(res, dir), { recursive: true });
        const items = [`  <string name="widget_nextservice_label">${escape(s.label)}</string>`];
        if (s.description) items.push(`  <string name="widget_nextservice_desc">${escape(s.description)}</string>`);
        fs.writeFileSync(path.join(res, dir, 'widget_strings.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${items.join('\n')}\n</resources>\n`);
      }
      const previewFr = path.join(res, 'drawable-fr');
      fs.mkdirSync(previewFr, { recursive: true });
      fs.copyFileSync(
        path.join(cfg.modRequest.projectRoot, 'assets/widget-preview-fr.png'),
        path.join(previewFr, 'nextservice_preview.png'),
      );
      return cfg;
    },
  ]);
};
