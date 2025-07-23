import {initApp} from './init';

initApp()
  .then(app => {
    app.start();
  })
  .catch(err => {
    console.log(err);
  });
