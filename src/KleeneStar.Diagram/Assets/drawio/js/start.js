/**
 * The settings the diagram editor starts with; it takes the place of draw.io's bootstrap.js and
 * PreConfig.js. Everything that would speak to a service is switched off here, and nothing depends
 * on it: the answer that delivers the page forbids every connection as well.
 */

/** The language and the appearance come with the address, the rest is fixed. */
var urlParams = (function () {
    const asked = new URLSearchParams(window.location.search);

    return {
        embed: "1",
        proto: "json",
        spin: "1",
        ui: "kennedy",
        lang: asked.get("lang") === "de" ? "de" : "en",
        dark: asked.get("dark") === "1" ? "1" : "0",
        // the dialog of KleeneStar has the buttons; the diagram counts as changed until it is attached
        saveAndExit: "0",
        noSaveBtn: "1",
        keepmodified: "1",
        noExitBtn: "1",
        libraries: "0",
        plugins: "0",
        math: "0",
        splash: "0",
        tidy: "0",
        offline: "1",
        stealth: "1",
        lockdown: "1",
        local: "1",
        pwa: "0",
        gapi: "0",
        db: "0",
        od: "0",
        gh: "0",
        gl: "0",
        tr: "0",
        browser: "0",
        sync: "manual"
    };
})();

var mxIsElectron = false;
var mxLoadedHash = "";
var mxFusionThemeBuild = "none";
var isLocalStorage = false;
var t0 = new Date();

window.DRAWIO_PUBLIC_BUILD = true;
window.EXPORT_URL = null;
window.DRAWIO_BASE_URL = document.baseURI.replace(/\/[^/]*$/, "");
window.DRAWIO_SERVER_URL = window.DRAWIO_BASE_URL + "/";
window.DRAWIO_LIGHTBOX_URL = window.DRAWIO_BASE_URL;
window.DRAWIO_GITLAB_URL = window.DRAWIO_BASE_URL;
window.DRAWIO_GITHUB_URL = window.DRAWIO_BASE_URL;
window.DRAWIO_GITHUB_API_URL = window.DRAWIO_BASE_URL;
window.GENERATE_URL = window.DRAWIO_BASE_URL;
window.ALLOW_CUSTOM_PLUGINS = false;

/** What the user interface offers; the names of the menu entries are those of draw.io's actions. */
window.DRAWIO_CONFIG = {
    enabledLibraries: ["general", "uml", "er", "flowchart"],
    defaultLibraries: "general;flowchart;uml;er",
    enableCustomLibraries: false,
    enableLocalFonts: false,
    enableExportUrl: false,
    enableAi: false,
    enableAiClipboard: false,
    enableTidy: false,
    enableChatGpt: false,
    enabledTemplateSections: [],
    hideMenus: ["help"],
    hideMenuItems: [
        // needs a service or a bundle that is left out
        "generate", "mermaid", "insertAdvanced", "insertTemplate", "insertLayout", "importFrom", "exportPdf", "exportVsdx", "exportUrl",
        "exportHtml", "exportAnimatedGif", "publishLink", "publish", "embed", "openLibraryFrom", "newLibrary", "plugins", "shapes",
        "scratchpad", "addToScratchpad", "revisionHistory", "share", "synchronize", "comments", "mathematicalTypesetting", "dataSources",
        "chooseLayout", "layoutSettings", "runLastLayout", "runLayout", "editLayout", "editOutline", "styleMyDiagram", "simpleExport",
        "googleFonts", "describeSelection",
        // belongs to KleeneStar: the settings of the account, the attachment, the way out
        "diagramLanguage", "language", "theme", "appearance", "configuration", "organizationAdmin", "allSettings", "rename", "print",
        "exit", "help", "about", "quickStart", "keyboardShortcuts", "support", "fullscreen", "openDevTools"
    ]
};

/**
 * Adds a script to the page. The editor asks for bundles it can do without; none of them exists
 * here, so nothing is loaded and the caller goes on.
 * @param {string} src - The address.
 * @param {Function} [onLoad] - What runs afterwards.
 */
function mxscript(src, onLoad) {
    if (onLoad) {
        window.setTimeout(onLoad, 0);
    }
}

/**
 * Adds a script to the page without waiting for it; see mxscript.
 */
function mxinclude() {
}

/**
 * Adds a meta element to the page.
 * @param {string} name - Its name.
 * @param {string} content - Its content.
 */
function mxmeta(name, content) {
    const element = document.createElement("meta");

    element.name = name;
    element.content = content;
    document.head.appendChild(element);
}
