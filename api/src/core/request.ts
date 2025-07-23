import {NextFunction, Request, Response, RequestHandler} from 'express';
import Container from 'typedi';
import {LogService} from '../services/core/logService';
import {RequestValidationError} from '../errors/requestValidationError';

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
       * @todo - refactor this into its own error handler function if needed (global error handler)
       */
      if (e instanceof RequestValidationError) {
        return wrapperRes.status(422).json({
          message: e.message,
          errors: e.fieldErrors,
        });
      } else {
        Container.get(LogService).logError(e);
      }
      return wrapperNext(e);
    }
  };
};
