import i18n from './i18n';

export const t = (key: string): string => {
  return i18n.t(key);
};

export const changeLanguage = (language: string) => {
  return i18n.changeLanguage(language);
};

export default t;
