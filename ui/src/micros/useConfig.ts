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

export const useConfig = () => {
    const getConfig = (): Config => {
        if (!config) {
            const appEnv = import.meta.env.VITE_APP_ENV;
            config = {
                appEnv: appEnv,
                apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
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
