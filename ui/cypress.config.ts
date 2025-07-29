import { defineConfig } from "cypress";

export default defineConfig({
    e2e: {
        baseUrl: "http://localhost:5173",
        setupNodeEvents(on) {
            on(`task`, {
                log(message) {
                    console.log(message);
                    return null;
                },
            });
            // implement node event listeners here
        },
    },
});
