// Assembles the diagram editor of KleeneStar.Diagram from the sources of draw.io.
//
//   git clone --depth 1 --branch v33.0.9 https://github.com/jgraph/drawio.git <checkout>
//   node tools/drawio/build.mjs <checkout>
//
// It reads the checkout only, needs no package and no network, and writes Assets/drawio, which is
// committed: neither the build of the plugin nor a running installation loads anything.
//
// What it takes is named here file by file, so nothing arrives with a new version of draw.io
// unnoticed. It leaves out
//   - what draw.io does not offer under an open license: the shape, stencil, icon and template
//     libraries (shapes/, stencils/, img/, templates/, js/shapes-*.min.js, js/stencils.min.js and
//     the palettes showing them), whose terms exclude a field of use;
//   - bundles whose license is not stated clearly in them (ELK, Mermaid, PlantUML, Gliffy, Visio,
//     org charts), and MathJax;
//   - every client of an online service (Google Drive, OneDrive, GitHub, GitLab, Trello, the
//     collaboration between browsers).
// The scripts are joined, not minified: only the lines of comments are dropped, those naming a
// copyright stay, and the plugin delivers the result compressed.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "33.0.9";

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, "../../src/KleeneStar.Diagram/Assets/drawio");
const checkout = process.argv[2] && resolve(process.argv[2]);

/** The scripts in the order of draw.io's own build (etc/build/build.xml, target app). */
const scripts = [
    "js/spin/spin.min.js",
    "js/sanitizer/purify.min.js",
    "js/deflate/pako.min.js",
    "js/rough/rough.min.js",
    "js/freehand/perfect-freehand.js",
    "own:base64.js",
    "js/diagramly/Init.js",
    "js/grapheditor/Init.js",
    "mxgraph/mxClient.js",
    ...["Editor", "EditorUi", "Sidebar", "Graph", "InlineToolbar", "InlineToolbarLook", "Format", "Shapes", "Actions", "Menus",
        "Toolbar", "Dialogs", "Omnibox"].map((name) => `js/grapheditor/${name}.js`),
    "js/diagramly/sidebar/Sidebar.js",
    ...["DrawioFile", "LocalFile", "LocalLibrary", "StorageFile", "StorageLibrary", "RemoteFile", "RemoteLibrary", "UrlLibrary",
        "EmbedFile", "Dialogs", "Editor", "EditorUi", "ConfigEditor", "DiffSync", "Settings", "DrawioFilePolling",
        "DrawioFileSync"].map((name) => `js/diagramly/${name}.js`),
    "own:stylesheet",
    "js/diagramly/util/mxAsyncCanvas.js",
    "js/diagramly/util/mxJsCanvas.js",
    ...["DrawioClient", "DrawioUser", "DrawioComment", "App", "Menus", "LayoutPicker", "UsedShapes", "PanelHost", "TouchSupport",
        "PreviewDialog", "TemplateBrowser", "StartScreen", "EditStyle", "CodeField", "CodeDialogs", "EmbedLayout",
        "MessageTemplate", "AuthLayout", "FormTemplate", "DataSourcesLayout", "LayoutForms", "LayoutCode", "CodeExamples",
        "ShortcutsSheet", "DraftLayout", "StorageBrowser", "TextOutlineLayout", "LibraryLayout", "SettingsLayouts",
        "PropertiesLayout", "RulesLayout", "Pages", "PageOverview", "UndoToast", "Trees", "ForceExplorer", "SpringHandle",
        "Minimal", "Omnibox", "OmniboxIndex", "mxRuler", "mxFreehand", "LightboxModern", "SimpleClassic",
        "FusionTheme"].map((name) => `js/diagramly/${name}.js`),
    "own:resources",
    "own:kleenestar.js"
];

/** The languages of KleeneStar; draw.io's default is English. */
const languages = ["resources/dia.txt", "resources/dia_de.txt"];

/** The files copied as they are. */
const copies = [
    "styles/grapheditor.css",
    "styles/high-contrast.css",
    "mxgraph/css/common.css",
    ...["close", "collapsed", "error", "expanded", "maximize", "minimize", "normalize", "point", "resize", "separator",
        "transparent", "warning", "window", "window-title", "button"].map((name) => `mxgraph/images/${name}.gif`),
    "mxgraph/images/warning.png",
    ...["1x1.png", "droptarget.png", "save.png", "spin.gif", "transparent.gif"].map((name) => `images/${name}`)
];

/** The files of this folder that stand beside draw.io's. */
const own = { "js/start.js": "start.js", "js/run.js": "run.js", "NOTICE.txt": "NOTICE.txt" };

/**
 * Ends the run with a reason.
 * @param {string} reason - What is wrong.
 */
function fail(reason) {
    console.error(reason);
    process.exit(1);
}

/**
 * Reads a file of the web application of draw.io.
 * @param {string} path - The path below src/main/webapp.
 * @returns {string} The text with unix line ends.
 */
function source(path) {
    return readFileSync(join(checkout, "src/main/webapp", path), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
}

/**
 * Reads a file of this folder.
 * @param {string} name - The name.
 * @returns {string} The text with unix line ends.
 */
function tool(name) {
    return readFileSync(join(here, name), "utf8").replace(/\r\n/g, "\n");
}

/**
 * Replaces what a source has to contain exactly once.
 * @param {string} text - The source.
 * @param {RegExp} pattern - What is replaced, with the flag g.
 * @param {string} value - What takes its place.
 * @param {string} what - What the pattern stands for, for the message.
 * @returns {string} The changed source.
 */
function replaceOnce(text, pattern, value, what) {
    const count = [...text.matchAll(pattern)].length;

    if (count !== 1) {
        fail(`${what}: expected once, found ${count} times. The sources of draw.io changed, look before adapting this file.`);
    }

    return text.replace(pattern, () => value);
}

/**
 * Drops the lines that are nothing but comment, which are half of draw.io's sources. A comment
 * block naming a copyright or a license stays.
 * @param {string} text - The script.
 * @returns {string} The script without them.
 */
function dropComments(text) {
    const lines = text.split("\n");
    const kept = [];

    for (let index = 0; index < lines.length; index++) {
        if (/^\s*\/\*/.test(lines[index])) {
            let end = index;

            while (end < lines.length && !lines[end].includes("*/")) {
                end++;
            }

            const block = lines.slice(index, end + 1);

            // code behind the end of the block, or an end that never comes: left alone
            if (end < lines.length && /\*\/\s*$/.test(lines[end])) {
                if (/copyright|license/i.test(block.join("\n"))) {
                    kept.push(...block);
                }
            } else {
                kept.push(...block);
            }

            index = end;
        } else if (!/^\s*\/\/|^\s*$/.test(lines[index])) {
            kept.push(lines[index]);
        }
    }

    return kept.join("\n");
}

/**
 * Returns a script of the bundle.
 * @param {string} name - Its name in the list above.
 * @returns {string} The text.
 */
function script(name) {
    switch (name) {
        case "own:stylesheet":
            // draw.io's build compiles the default styles into the bundle the same way
            return `Graph.prototype.defaultThemes['default-style2'] = mxUtils.parseXml(${JSON.stringify(source("styles/default.xml").replace(/[\n\t]/g, ""))}).documentElement;\n`
                + "Graph.prototype.defaultThemes['darkTheme'] = Graph.prototype.defaultThemes['default-style2'];\n";
        case "own:resources":
            return `window.KLEENESTAR_DIAGRAM_BUNDLES = ${JSON.stringify(Object.fromEntries(languages.map((path) => [path, source(path)])))};\n`;
        case "js/diagramly/sidebar/Sidebar.js": {
            // the index of the search describes the libraries left out
            let text = source(name);

            text = replaceOnce(text, /^\tSidebar\.prototype\.tagIndex = '[^'\n]*';$/gm, "\tSidebar.prototype.tagIndex = null;", "tag index");

            return replaceOnce(text, /^\tSidebar\.prototype\.searchIndexData = '[^'\n]*';$/gm, "\tSidebar.prototype.searchIndexData = null;", "search index");
        }
        case "js/diagramly/Pages.js":
            // a link to the project on the web, with a logo that is no part of this editor
            return replaceOnce(source(name), /^\t\tvar ghLink = [\s\S]*?this\.tabContainer\.appendChild\(ghLink\);$/gm, "", "link to GitHub");
        default:
            return name.startsWith("own:") ? tool(name.slice(4)) : source(name);
    }
}

/**
 * Writes a file of the assets.
 * @param {string} path - The path below Assets/drawio.
 * @param {string|Buffer} content - The content.
 */
function write(path, content) {
    const file = join(target, path);

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
}

if (!checkout || !existsSync(join(checkout, "src/main/webapp/js/diagramly/App.js"))) {
    fail("Usage: node build.mjs <checkout of https://github.com/jgraph/drawio>");
}

const found = /^var mxClient=\{VERSION:"([^"]+)"/.exec(source("mxgraph/mxClient.js"))?.[1];

if (found !== VERSION) {
    fail(`The checkout holds draw.io ${found}, this file was written for ${VERSION}. Compare the lists above with etc/build/build.xml first.`);
}

// the terms a new version might change
const license = readFileSync(join(checkout, "LICENSE"), "utf8");

if (!/Apache License\s+Version 2\.0, January 2004/.test(license) || /atlassian/i.test(license)) {
    fail("The LICENSE of the checkout is not the plain Apache License 2.0.");
}

const banner = `/*
 * The diagram editor of KleeneStar.Diagram, assembled from draw.io ${VERSION}
 * (https://github.com/jgraph/drawio, Apache License 2.0) by tools/drawio/build.mjs.
 *
 * MODIFIED: this is not draw.io as its authors publish it. The clients of online services, the shape,
 * stencil, icon and template libraries and several layouts and importers are left out, the search index
 * of the libraries is removed, and the parts headed "KleeneStar" are added. The licenses of all parts
 * are in NOTICE.txt.
 */
`;

const bundle = banner + scripts.map((name) => {
    const title = name.startsWith("own:") ? `KleeneStar: ${name.slice(4)}` : `draw.io: ${name}`;

    return `\n/* ---- ${title} ---- */\n${dropComments(script(name))}\n;\n`;
}).join("");

rmSync(target, { recursive: true, force: true });

write("js/editor.js", bundle.replaceAll("@DRAWIO-VERSION@", VERSION));

for (const path of copies) {
    write(path, readFileSync(join(checkout, "src/main/webapp", path)));
}

for (const [path, name] of Object.entries(own)) {
    write(path, tool(name));
}

write("LICENSE.txt", license.replace(/\r\n/g, "\n"));

// the package carries them beside the assembly as well, where nobody has to look into it
writeFileSync(resolve(here, "../../licenses/draw.io.lic"), license.replace(/\r\n/g, "\n"));
writeFileSync(resolve(here, "../../licenses/third-party-notices.lic"), tool("NOTICE.txt"));

console.log(`draw.io ${VERSION}: ${scripts.length} scripts, ${copies.length} files, ${(Buffer.byteLength(bundle) / 1e6).toFixed(1)} MB`);
