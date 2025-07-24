export type Config = {
    apiBaseUrl: string;
    storage: {
        authTokenKey: string;
    };
};

/**
 * @IMPORTANT - not using state on purpose to keep it singleton.
 */
let config: Config | undefined;

export const useConfig = () => {
    const getConfig = (): Config => {
        if (!config) {
            const appEnv = import.meta.env.VITE_APP_ENV;
            config = {
                apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
                storage: {
                    authTokenKey: `${appEnv}_auth_token`,
                },
            };
        }
        return config;
    };

    return {
        getConfig,
    };
};
