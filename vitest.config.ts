import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
    resolve: {
        alias: {
            "azure-devops-extension-api": path.resolve(__dirname, "test/harness/service-ids.ts")
        }
    },
    test: {
        include: ["test/unit/**/*.test.ts"],
        environment: "node"
    }
});
