import {Service} from 'typedi';

@Service()
export class LogService {
  public logError(error: Error | string | unknown) {
    // TODO - use some kind of library or do some sort of formatting if needed.
    console.error(error);
  }

  public logInfo(message: unknown) {
    console.log(message);
  }
}
