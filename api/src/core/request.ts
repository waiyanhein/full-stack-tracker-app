import {NextFunction, Request, Response, RequestHandler} from 'express';
import Container from 'typedi';
import {LogService} from '../services/core/logService';

export const asyncRequestHandler = (
  fn: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => Promise<Response | void>,
): RequestHandler => {
  return async (
    wrapperReq: Request,
    wrapperRes: Response,
    wrapperNext: NextFunction,
  ) => {
    try {
      await fn(wrapperReq, wrapperRes, wrapperNext);
    } catch (e) {
      /**
       * @todo - alert or log the error
       * @todo - implement application error handler.
       */
      Container.get(LogService).logError(e);
      return wrapperNext(e);
    }
  };
};
