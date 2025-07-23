export type FieldValidationError = {
  fieldName: string;
  errors: string[];
};

export class RequestValidationError extends Error {
  constructor(
    public fieldErrors: FieldValidationError[],
    public statusCode: number = 422,
  ) {
    super('Request validation error');
    this.name = 'RequestValidationError';
  }
}
