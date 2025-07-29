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

/**
 * @todo - this area needs improvement. There must be a better way to handle this.
 * At least the mess is contained in this layer if it's a mess.
 */
const getEnvVariable = (name: string, envSource: "window" | "import.meta.env"): string => {
    let value = window.env?.[name];
    if (envSource === "import.meta.env") {
        value = import.meta.env[name];
    } else {
        value = window.env?.[name];
    }

    return value ?? "";
};

const getEnvSource = (): "window" | "import.meta.env" => {
    let value = window.env?.["ENV_VAR_SOURCE"];
    if (isNil(value)) {
        value = import.meta.env["ENV_VAR_SOURCE"];
    }

    return value === "window" ? "window" : "import.meta.env";
};

export const useConfig = () => {
    const getConfig = (): Config => {
        if (!config) {
            const envSource = getEnvSource();
            const appEnv = getEnvVariable("VITE_APP_ENV", envSource);
            config = {
                appEnv: appEnv,
                apiBaseUrl: getEnvVariable("VITE_API_BASE_URL", envSource),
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
