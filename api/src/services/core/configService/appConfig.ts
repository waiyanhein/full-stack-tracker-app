export type AppConfig = {
  env: string;
  database: {
    url: string;
    idleTimeoutMillis?: number;
  };
  auth: {
    secretKey: string; // in seconds
    tokenExpiresIn: number;
  };
};
