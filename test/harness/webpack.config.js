const path = require("path");

module.exports = {
    mode: "development",
    devtool: "cheap-module-source-map",
    entry: { index: path.resolve(__dirname, "../../src/index.ts") },
    output: {
        path: path.resolve(__dirname, ".build"),
        filename: "[name].js"
    },
    resolve: {
        extensions: [".ts", ".js"],
        alias: {
            "azure-devops-extension-sdk": path.resolve(__dirname, "fake-sdk.ts"),
            "azure-devops-extension-api": path.resolve(__dirname, "service-ids.ts")
        }
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                exclude: /node_modules/,
                use: {
                    loader: "babel-loader",
                    options: { presets: ["@babel/preset-env", "@babel/preset-typescript"] }
                }
            }
        ]
    }
};
