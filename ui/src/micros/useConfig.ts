import { isNil } from "lodash";

/**
 * @todo - move this to a global.d.ts file as this is a declaration file.
 */
declare global {
    interface Window {
        env: Record<string, string | undefined>;
    }
}

export type Config = {
    appEnv: string;
    apiBaseUrl: string;
    storage: {
        authTokenKey: string;
    };
    nearestLocation: {
        limit: number;
        radiusInKm: number;
    };
};

/**
 * @IMPORTANT - not using state on purpose to keep it singleton.
 */
let config: Config | undefined;

const getEnvVariable = (name: string): string => {
    let value = window.env?.[name];
    if (isNil(value)) {
        value = import.meta.env[name];
    }

    return value ?? "";
}

export const useConfig = () => {
    const getConfig = (): Config => {
        if (!config) {
            const appEnv = getEnvVariable("VITE_APP_ENV");
            config = {
                appEnv: appEnv,
                apiBaseUrl: getEnvVariable("VITE_API_BASE_URL"),
                storage: {
                    authTokenKey: `${appEnv}_auth_token`,
                },
                nearestLocation: {
                    limit: 50,
                    radiusInKm: 20,
                },
            };
        }
        return config;
    };

    return {
        getConfig,
    };
};
