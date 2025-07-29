import "./App.css";
import "../node_modules/leaflet/dist/leaflet.css";
import { AppStoreProvider } from "./contexts/appStoreContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Tracker } from "./Tracker";
import { ErrorBoundary } from "react-error-boundary";
import { ApiError } from "./micros/useApi";
import React from "react";
import { useStorage } from "./micros/useStorage";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 5 * 60 * 1000,
            retry: 3,
            refetchOnWindowFocus: false,
            enabled: false,
            throwOnError: true,
        },
    },
});

export const App = () => {
    const storage = useStorage();

    return (
        <ErrorBoundary
            fallbackRender={({ error }) => {
                let errorMessage = "Something went wrong";
                if (error instanceof ApiError) {
                    errorMessage = error.error;
                } else if (error instanceof Error) {
                    errorMessage = error.message;
                }

                /**
                 * @todo - prettify
                 */
                return (
                    <div>
                        <p>{errorMessage}</p>
                        <button
                            onClick={() => {
                                storage.clear();
                                window.location.reload();
                            }}
                        >
                            Reload
                        </button>
                    </div>
                );
            }}
        >
            <React.Suspense fallback={<div>Loading...</div>}>
                <QueryClientProvider client={queryClient}>
                    <AppStoreProvider>
                        <Tracker />
                    </AppStoreProvider>
                </QueryClientProvider>
            </React.Suspense>
        </ErrorBoundary>
    );
};
