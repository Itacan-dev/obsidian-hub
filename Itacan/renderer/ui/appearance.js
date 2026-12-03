import preferences from '../../contracts/preferences.cjs';

export function bindAppearance(root) {
  return function applyAppearance(values) {
    const settings = {...preferences.defaults, ...values};
    const theme = Object.hasOwn(preferences.themes, settings.theme) ? settings.theme : preferences.defaults.theme;
    root.dataset.theme = theme;
    root.dataset.scheme = preferences.themes[theme].scheme;
    for (const key of ['accent','density','textSize','motion','readingWidth']) {
      root.dataset[key] = settings[key];
    }
  };
}
