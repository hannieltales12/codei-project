// Versão do app (vem do package.json, injetada pelo Vite) e flags.
/* global __APP_VERSION__ */
export const VERSAO_APP = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';
