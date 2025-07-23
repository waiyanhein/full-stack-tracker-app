import {v4 as uuidv4} from 'uuid';
import {Service} from 'typedi';

@Service()
export class CryptoService {
  public generateUUID() {
    return uuidv4();
  }
}
