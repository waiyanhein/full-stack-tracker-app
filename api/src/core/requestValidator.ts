import {ZodError} from 'zod';
import * as zod from 'zod';
import {Request} from 'express';
import {
  FieldValidationError,
  RequestValidationError,
} from '../errors/requestValidationError';

/**
 * @TODO
 * - trying converting this into a decorator.
 * - validate and validateQsParams are almost identical. Refactor.
 */
export abstract class RequestValidator<
  ValidatableSchema extends zod.ZodTypeAny,
> {
  abstract getSchema(): ValidatableSchema;

  public async validate(
    request: Request,
  ): Promise<zod.infer<ValidatableSchema>> {
    try {
      const rawPayload = request.body;
      const validatedPayload = await this.getSchema().parseAsync(rawPayload);

      return validatedPayload;
    } catch (e) {
      if (e instanceof ZodError) {
        throw this.parseValidationError(e);
      }

      throw e;
    }
  }

  public async validateQsParams(
    request: Request,
  ): Promise<zod.infer<ValidatableSchema>> {
    try {
      const rawPayload = request.query;
      const validatedPayload = await this.getSchema().parseAsync(rawPayload);

      return validatedPayload;
    } catch (e) {
      if (e instanceof ZodError) {
        throw this.parseValidationError(e);
      }

      throw e;
    }
  }

  public failValidation(errorOrErrors: string | FieldValidationError[]) {
    if (typeof errorOrErrors === 'string') {
      throw new RequestValidationError([
        {
          fieldName: 'unknown',
          errors: [errorOrErrors],
        },
      ]);
    }

    throw new RequestValidationError(errorOrErrors);
  }

  private parseValidationError = (error: ZodError): RequestValidationError => {
    try {
      const fieldErrorsMap: Record<string, string[]> = {};
      for (const fieldError of error.issues) {
        const fieldName = fieldError.path.map(seg => seg.toString()).join('.');
        if (!fieldErrorsMap[fieldName]) {
          fieldErrorsMap[fieldName] = [];
        }
        fieldErrorsMap[fieldName].push(fieldError.message);
      }

      const parsedErrors: {
        fieldName: string;
        errors: string[];
      }[] = [];

      for (const fieldName in fieldErrorsMap) {
        parsedErrors.push({
          fieldName,
          errors: fieldErrorsMap[fieldName],
        });
      }

      return new RequestValidationError(parsedErrors);
    } catch (err) {
      let errorMessage =
        'An unknown error occurred while parsing the validation error';
      if (err instanceof Error) {
        errorMessage = err.message;
      }
      return new RequestValidationError([
        {
          fieldName: 'unknown',
          errors: [errorMessage],
        },
      ]);
    }
  };
}
