// Builds the extension against the fake SDK and serves the harness page.
// Usage: npm run harness   (then open http://localhost:3100)
const http = require("http");
const fs = require("fs");
const path = require("path");
const webpack = require("webpack");
const config = require("./webpack.config.js");

const port = Number(process.env.HARNESS_PORT || 3100);
const publicDir = path.join(__dirname, "public");
const buildDir = path.join(__dirname, ".build");
const types = { ".html": "text/html", ".js": "text/javascript", ".map": "application/json" };

function build() {
    return new Promise((resolve, reject) => {
        webpack(config, (err, stats) => {
            if (err) return reject(err);
            if (stats.hasErrors()) return reject(new Error(stats.toString({ all: false, errors: true })));
            resolve();
        });
    });
}

function serve(req, res) {
    const name = req.url.split("?")[0] === "/" ? "index.html" : path.basename(req.url.split("?")[0]);
    const file = [path.join(publicDir, name), path.join(buildDir, name)].find(f => fs.existsSync(f));
    if (!file) {
        res.writeHead(404);
        return res.end();
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
}

build()
    .then(() => http.createServer(serve).listen(port, () => console.log(`Harness ready at http://localhost:${port}`)))
    .catch(e => {
        console.error(e);
        process.exit(1);
    });
