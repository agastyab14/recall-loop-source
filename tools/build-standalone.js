/* node tools/build-standalone.js : one HTML file with styles, fonts, scripts and content inside. */
const fs = require("fs"), path = require("path"), P = path.join(__dirname, "..", "public"), rd = (f) => fs.readFileSync(path.join(P, f), "utf8");
const css = rd("styles.css").replace(/url\("(fonts\/[^"]+)"\)/g, (_, f) => `url("data:font/woff2;base64,${fs.readFileSync(path.join(P, f)).toString("base64")}")`);
let html = rd("index.html").replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`);
for (const f of ["content.js", "engine.js", "grader.js", "app.js"]) html = html.replace(`<script src="${f}"></script>`, () => `<script>\n${rd(f).replace(/<\/script/gi, "<\\/script")}\n</script>`);
if (/src="[^"]+\.js"|href="styles/.test(html)) throw new Error("something was not inlined");
fs.mkdirSync(path.join(__dirname, "..", "dist"), { recursive: true }); fs.writeFileSync(path.join(__dirname, "..", "dist", "recall-loop.html"), html); console.log("dist/recall-loop.html", Math.round(html.length / 1024) + " KB");
