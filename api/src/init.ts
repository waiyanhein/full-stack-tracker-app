import {Application} from './application';

export const initApp = async () => {
  const app = new Application();
  await app.init();
  return app;
};
