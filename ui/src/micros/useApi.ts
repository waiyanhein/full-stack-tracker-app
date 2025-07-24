import { isNil } from "lodash";
import type { RegisterResDto } from "../resDtos/registerResDto";
import { useConfig } from "./useConfig";
import type { ValidateSessionResDto } from "../resDtos/validateSessionResDto";
import { useStorage } from "./useStorage";

type ApiValidationErrorResDto = {
    error: string;
    fieldErrors: {
        fieldName: string;
        errors: string[];
    }[];
};

export class ApiError extends Error {
    public statusCode: number;
    public error: string;
    public fieldErrors: {
        fieldName: string;
        error: string;
    }[] = [];

    constructor(
        statusCode: number,
        error: string,
        fieldErrors: ApiValidationErrorResDto["fieldErrors"] = [],
    ) {
        super(`Something went wrong fetching data from the API.`);
        this.name = "ApiError";
        this.statusCode = statusCode;
        this.error = error;
        if (fieldErrors.length) {
            for (const apiFieldError of fieldErrors) {
                this.fieldErrors.push({
                    fieldName: apiFieldError.fieldName,
                    error: apiFieldError.errors[0],
                });
            }
        }
    }
}

export const useApi = () => {
    const config = useConfig();
    const storage = useStorage();

    const makeApiRequest = async <ResponseDataType>({
        method,
        path,
        body,
        headers,
        authToken,
    }: {
        path: string;
        method: "GET" | "PUT" | "POST" | "DELETE";
        body?: Record<string, unknown>;
        headers?: HeadersInit;
        authToken?: string;
    }): Promise<ResponseDataType> => {
        let response: Response | undefined;
        try {
            let finalHeders: HeadersInit = {
                "Content-Type": "application/json",
            };
            if (!isNil(authToken)) {
                finalHeders["Authorization"] = `Bearer ${authToken}`;
            }
            if (!isNil(headers)) {
                finalHeders = {
                    ...finalHeders,
                    ...headers,
                };
            }

            response = await fetch(`${config.getConfig().apiBaseUrl}${path}`, {
                headers: finalHeders,
                method,
                body: isNil(body) ? undefined : JSON.stringify(body),
            });
            if (response.ok) {
                const responseData = await response.json();
                return responseData;
                /**
                 * @todo - consider using Switch statement instead of if-else.
                 */
            } else if (response.status === 422) {
                const responseData: ApiValidationErrorResDto = await response.json();
                throw new ApiError(response.status, responseData.error, responseData.fieldErrors);
            } else if (response.status === 401) {
                /**
                 * @todo - token is no longer valid. Refresh the auth token.
                 */
                throw new ApiError(response.status, "Unauthorized action!");
            } else {
                const responseData: { error?: string; message?: string } = await response.json();
                if (responseData.error) {
                    throw new ApiError(response.status, responseData.error);
                } else if (responseData.message) {
                    throw new ApiError(response.status, responseData.message);
                } else {
                    throw new ApiError(response.status, `Unable to communicate with the API.`);
                }
            }
        } catch (e) {
            if (e instanceof ApiError) {
                throw e;
            } else {
                /**
                 * @todo - maybe let the error boundary handle this.
                 */
                throw new Error(`Something went wrong!`);
            }
        }
    };

    const device = {
        register: async () => {
            return makeApiRequest<RegisterResDto>({
                path: "/device",
                method: "POST",
                body: {},
            });
        },
        validateSession: async () => {
            const authToken = storage.getItem(config.getConfig().storage.authTokenKey);
            return makeApiRequest<ValidateSessionResDto>({
                path: "/device/validate-session",
                method: "GET",
                authToken: authToken ?? undefined,
            });
        },
    };

    return {
        device,
    };
};
