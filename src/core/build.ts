// Which copy of the app this is: the live one at <base>/ or the dev one at <base>/dev/ (see deploy.yml).

/** True in the dev copy (`vite build --mode dev`). */
export const IS_DEV = import.meta.env.MODE === 'dev';

/** Where the other copy lives. */
export const OTHER_VERSION_URL = IS_DEV
  ? import.meta.env.BASE_URL.replace(/dev\/$/, '')
  : `${import.meta.env.BASE_URL}dev/`;
