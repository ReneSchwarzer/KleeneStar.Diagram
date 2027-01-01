import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

// the page and the helpers are the core's, whose repository lies in the workspace folder KleeneStar beside this one
import { load } from "../../../../KleeneStar/KleeneStar.Core/src/KleeneStar.Core.Test/Assets/editor.addon.stub.mjs";

const FRAME = "https://ks.example/api/frame";
const PICTURE = "https://ks.example/api/picture";
const PATH = "/kleenestar/attachments/preview?id=0a000000-0000-4000-8000-000000000001";
const ALIGN = { name: "align", type: "select", default: "left", options: ["left", "center", "right", "wrap-left", "wrap-right"].map((value) => ({ value, label: value })) };
const script = (name) => readFileSync(new URL("../../KleeneStar.Diagram/Assets/js/" + name, import.meta.url), "utf8");

// the elements of the stub know the text of an element, not how to set it
const node = Object.getPrototypeOf(Object.getPrototypeOf(load().element("a")));

Object.defineProperty(node, "textContent", { ...Object.getOwnPropertyDescriptor(node, "textContent"), set(text) { this.replaceChildren(text); } });

/**
 * Loads the scripts of the add-on into a page with one editor, whose dialog, frame and network the test plays.
 */
function open({ language = "en", upload = "/api/1/editor/media?object=DOC-1", answer = { ok: true, data: { id: "2", uri: PATH + "9", width: 10, height: 5 } }, picture = true, surface = null } = {}) {
    const page = load({ language });
    const { element } = page;
    const sent = [], uploads = [], listeners = [], confirms = [], timers = [];
    const editor = element("div", { id: "editor-1" });
    const body = element("body");
    let addon = null, plugin = null;

    /** The dialog of the framework, reduced to what is used of it. */
    class ModalCtrl {
        constructor(node) {
            this._element = node;
            node.contentWindow = null;
        }

        show() { this._element.open = true; }
        hide() {
            if (this._element.open) {
                this._element.open = false;
                this._element.listeners.close?.();
            }
        }
        destroy() { this.destroyed = true; }
    }

    const texts = new Map();
    const webui = {
        Ctrl: class { constructor(node) { this._element = node; } },
        ModalCtrl,
        ModalConfirm: class {
            confirmation(title, text, action, options) { confirms.push({ title, text, action, options }); }
            show() { }
            destroy() { }
        },
        Controller: { registerClass: (name, type) => { page.controllers[name] = type; }, getInstanceByElement: (node) => node === editor && !surface ? { imageUploadUri: upload } : null,
            // the editor of a comment is no instance of its own, the control around it is
            getClosestInstance: (node) => node === editor ? surface ?? { imageUploadUri: upload } : null },
        // the carousel of the framework, whose setting for the alignment the add-on takes over
        EditorAddOns: { register: (name, definition) => { addon = definition; }, get: (name) => name === "carousel" ? { properties: [{ name: "interval" }, ALIGN, { name: "width" }] } : null },
        EditorPlugins: { register: (name, order, members) => { plugin = members; } },
        Icon: { create: (name) => ({ name }), label: (button, icon, text) => { button.icon = icon; button.replaceChildren(text); } },
        I18N: {
            register: (lang, plugin, entries) => lang === language && Object.entries(entries).forEach(([key, value]) => texts.set(plugin + ":" + key, value)),
            translate: (key) => {
                assert.ok(texts.has(key) || key.startsWith("webexpress.webui:"), key);
                return texts.get(key) ?? key;
            }
        },
        Transport: { upload: async (address, form) => { uploads.push({ address, form }); return typeof answer === "function" ? answer() : answer; } }
    };
    const window = {
        location: { href: "https://ks.example/kleenestar/document/DOC-1" },
        addEventListener: (_, listener) => listeners.push(listener),
        setTimeout: (action, delay) => timers.push({ action, delay }),
        clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].cleared = true; },
        atob
    };
    const context = {
        webexpress: { webui }, window, URL, Blob, FormData, AbortController, DataView, Uint8Array, JSON, console,
        kleenestar: {
            core: {
                EditorAddons: {
                    category: "KleeneStar",
                    el: (tag, attributes, ...children) => element(tag, Object.fromEntries(Object.entries(attributes).filter(([, x]) => x !== null && x !== undefined)), ...children),
                    note: (text) => element("span", { class: "ks-addon-quiet" }, text),
                    quiet: (node, text) => node.replaceChildren(element("span", { class: "ks-addon-quiet" }, text)),
                    endpoint: (name) => ({ "kleenestar.diagram.frame": FRAME, "kleenestar.diagram.picture": PICTURE })[name] ?? null
                }
            }
        },
        document: { body, documentElement: { lang: language, getAttribute: () => "dark" }, getElementById: (id) => id === "editor-1" ? editor : null },
        fetch: async () => ({ ok: picture, headers: { get: () => "image/png" }, blob: async () => "blob" }),
        FileReader: class { readAsDataURL() { this.result = "data:image/png;base64,AAAA"; this.onload(); } }
    };

    ["i18n/en.js", "i18n/de.js", "kleenestar.diagram.dialog.js", "kleenestar.diagram.field.js", "editor/addons/diagram.js", "editor/plugins/diagram.js"].forEach((name) => runInNewContext(script(name), context, { filename: name }));

    const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

    return {
        addon, plugin, element, editor, body, confirms, timers, texts, uploads, sent, settle,
        controller: page.controllers["wx-kleenestar-addon-diagram"],
        field: (id = "editor-1-addon-properties-image") => addon.properties[0].create(id),

        /** Returns the dialog on the page and answers as its frame does. */
        dialog() {
            const node = body.children.at(-1), frame = node.querySelector("iframe");

            frame.contentWindow ??= { postMessage: (message, target) => sent.push({ ...JSON.parse(message), target }) };

            return {
                node, frame, save: node.querySelector(".ks-diagram-save"), note: node.querySelector(".ks-diagram-note"),
                say: async (message, source = frame.contentWindow) => {
                    listeners.forEach((x) => x({ source, data: typeof message === "string" ? message : JSON.stringify(message) }));
                    await settle();
                }
            };
        }
    };
}

/** A PNG header of the given size, as the frame sends it. */
function png(width, height) {
    const bytes = Buffer.alloc(40);

    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(height, 20);

    return "data:image/png;base64," + bytes.toString("base64");
}

test("the text shows the picture and nothing else, from this installation only", () => {
    for (const language of ["en", "de"]) {
        const { addon, texts } = open({ language });
        const label = texts.get("kleenestar.diagram:addon.label");
        const shown = addon.build({ image: PATH, alt: "How it works", width: "50", align: "center" });

        assert.deepEqual(shown.children.map((x) => x.tag), ["img"]);
        assert.deepEqual([shown.children[0].attributes.src, shown.children[0].attributes.alt, shown.children[0].attributes["data-width"], shown.attributes["data-align"]], [PATH, "How it works", "50", "center"]);
        assert.equal(addon.build({ image: PATH, width: "7000", align: "x" }).children[0].attributes.alt, label);
        assert.equal(addon.build({ image: PATH, width: "7000" }).children[0].attributes["data-width"], undefined);

        for (const image of [undefined, "", "https://example.com/a.png", "//example.com/a.png", "/\\example.com/a.png", "/\t/example.com/a.png", "/\n/example.com/a.png", "/\r\\example.com/a.png", "javascript:alert(1)", "data:image/png;base64,AAAA"]) {
            assert.equal(addon.build({ image }).querySelector("img"), null, String(image));
        }
    }
});

test("the settings are those of a picture and of the carousel, with the text flowing around", () => {
    const { addon } = open();

    assert.deepEqual(Array.from(addon.properties, (x) => x.name), ["image", "alt", "align", "width"]);
    assert.equal(addon.properties[2], ALIGN);
    // the block floats, not the picture in it
    assert.equal(addon.build({ image: PATH, align: "wrap-right" }).attributes["data-align"], undefined);
});

test("the size is a slider from that of the drawing to the full line", () => {
    const { addon } = open();
    const original = "webexpress.webui:editor.image.size.original";
    const field = addon.properties.find((x) => x.name === "width").create("size");
    const input = field.querySelector("input"), output = field.querySelector("output");

    assert.deepEqual([input.attributes.id, input.attributes.type, output.attributes.for], ["size", "range", "size"]);

    for (const [stored, slider, value, text] of [["", "15", "", original], [undefined, "15", "", original], ["25", "25", "25", "25 %"], ["100", "100", "100", "100 %"],
        // the style sheet of the framework has no such width, and the text shows the size of the drawing
        ["33", "15", "", original], ["10", "15", "", original], ["7000", "15", "", original]]) {
        field.value = stored;
        assert.deepEqual([input.value, field.value, output.textContent, input.attributes["aria-valuetext"]], [slider, value, text, text], String(stored));
        assert.equal(addon.build({ image: PATH, width: stored }).children[0].attributes["data-width"], value || undefined, String(stored));
    }

    input.value = "20";
    input.listeners.input();
    assert.deepEqual([field.value, output.textContent], ["20", "20 %"]);

    input.value = "15";
    input.listeners.input();
    assert.deepEqual([field.value, output.textContent], ["", original]);
});

test("a picture is shown in the size it was drawn in, and one that is gone is told", () => {
    const { addon, controller, texts } = open();
    const shown = addon.build({ image: PATH }), image = shown.children[0];

    image.naturalWidth = 400;
    new controller(shown);
    image.listeners.load();
    assert.equal(image.width, 200);

    image.listeners.error();
    assert.equal(shown.textContent, texts.get("kleenestar.diagram:addon.gone"));

    const wide = addon.build({ image: PATH, width: "100" });

    Object.assign(wide.children[0], { naturalWidth: 400, complete: true });
    new controller(wide);
    assert.equal(wide.children[0].width, undefined);
    new controller(addon.build({}));
});

test("a diagram belongs to the object of its editor, and an editor without one draws none", () => {
    for (const [options, id] of [[{ upload: "" }], [{ upload: undefined, }, "another-addon-properties-image"]]) {
        const page = open(options);
        const field = page.field(id);

        field.value = "";
        assert.equal(field.querySelector("button").disabled, true);
        assert.equal(field.children.at(-1).textContent, page.texts.get("kleenestar.diagram:field.unsaved"));
    }
});

test("the pen opens the diagram editor at once and saves into the text, the gear has the rest", async () => {
    const page = open();
    const { addon, texts } = page;
    const saved = [];
    const edit = (image, other = page) => other.addon.edit({ editor: { _element: other.editor }, data: { image }, save: (data) => saved.push({ ...data }) });

    assert.deepEqual(Array.from(addon.properties).filter((x) => x.content).map((x) => x.name), ["image"]);

    // its dialog is returned, so the caret comes back once it is closed
    assert.equal(edit(PATH)._element, page.dialog().node);

    const dialog = page.dialog();

    assert.equal(dialog.node.querySelector(".ks-diagram-hint").textContent, texts.get("kleenestar.diagram:field.hint"));
    await dialog.say({ event: "init" });
    await dialog.say({ event: "load" });
    await dialog.say({ event: "save" });
    await dialog.say({ event: "export", data: png(40, 20) });
    assert.equal(page.uploads[0].address, PICTURE + "?object=DOC-1&replaces=" + PATH.split("=")[1]);
    assert.deepEqual(saved, [{ image: PATH + "9" }]);
    assert.equal(dialog.node.open, false);

    // who writes an internal comment knows who will see the diagram
    const comment = open({ surface: { useService: () => ({ baseUri: "/kleenestar/api/1/comments/DOC-7" }) } });

    edit("", comment);
    assert.equal(comment.dialog().node.querySelector(".ks-diagram-hint").textContent, comment.texts.get("kleenestar.diagram:field.hint.comment"));

    // without an object the field takes its place and says why
    assert.equal(edit("", open({ upload: "" })), false);
});

test("a double click opens a diagram as the pen does, but not on the buttons of its frame", () => {
    const { plugin, element } = open();
    const image = element("img", {}), icon = element("i", {}), word = element("span", {});
    const frame = element("div", { "data-addon-id": "ks-diagram" }, element("button", {}, icon), image);
    const other = element("div", { "data-addon-id": "ks-math" }, word);
    const opened = [], listeners = {}, stopped = [];
    const surface = { contains: (x) => x === frame || x === other };
    const editor = { getEditorElement: () => surface, listen: (node, name, listener) => { assert.equal(node, surface); listeners[name] = listener; }, _addonPlugin: { _openContentForNode: (...args) => opened.push(args) } };
    const twice = (target) => listeners.dblclick({ target, preventDefault: () => stopped.push(target) });

    plugin.init(editor);
    [image, icon, word].forEach(twice);
    assert.deepEqual(opened, [[editor, frame]]);
    assert.deepEqual(stopped, [image]);

    // a text that cannot be changed now
    editor.disabled = true;
    twice(image);
    assert.equal(opened.length, 1);
});

test("a comment keeps its diagram with the object its thread belongs to", async () => {
    const surface = (baseUri) => ({ useService: (name) => name === "data" ? { baseUri } : null });

    for (const language of ["en", "de"]) {
        const page = open({ language, surface: surface("/kleenestar/api/1/comments/DOC-7") });
        const field = page.field();

        field.value = "";
        assert.equal(field.querySelector("button").disabled, false);
        // an internal comment does not hide its attachment
        assert.equal(field.children.at(-1).textContent, page.texts.get("kleenestar.diagram:field.hint.comment"));

        field.querySelector("button").listeners.click();

        const dialog = page.dialog();

        await dialog.say({ event: "init" });
        await dialog.say({ event: "load" });
        await dialog.say({ event: "save" });
        await dialog.say({ event: "export", data: png(40, 20) });
        assert.equal(page.uploads[0].address, PICTURE + "?object=DOC-7");
        assert.equal(field.value, PATH + "9");
    }

    // a control that writes something else names no object
    for (const other of [surface("/kleenestar/api/1/issues/DOC-7"), surface(""), { useService: () => null }, {}]) {
        const field = open({ surface: other }).field();

        field.value = "";
        assert.equal(field.querySelector("button").disabled, true);
    }
});

test("a new diagram is drawn, attached and handed to the settings", async () => {
    const page = open();
    const field = page.field();

    field.value = "";
    assert.equal(field.querySelector("button").attributes["aria-label"], page.texts.get("kleenestar.diagram:field.add"));
    field.querySelector("button").listeners.click();

    const dialog = page.dialog();

    assert.equal(dialog.frame.src, FRAME + "?lang=en&dark=1");
    assert.equal(dialog.frame.attributes.sandbox, "allow-scripts allow-downloads allow-modals");
    assert.equal(dialog.save.attributes.disabled, "");

    // another window has no say
    await dialog.say({ event: "init" }, {});
    await dialog.say("no json");
    assert.equal(page.sent.length, 0);

    await dialog.say({ event: "init" });
    assert.deepEqual(page.sent.at(-1), { action: "load", autosave: 1, xml: "", target: "*" });
    await dialog.say({ event: "load" });
    assert.equal(dialog.save.disabled, false);

    dialog.save.listeners.click();
    assert.equal(page.sent.at(-1).actionName, "save");
    await dialog.say({ event: "save" });
    assert.deepEqual([page.sent.at(-1).action, page.sent.at(-1).format, page.sent.at(-1).scale], ["export", "xmlpng", 2]);
    assert.equal(dialog.save.disabled, true);

    await dialog.say({ event: "export", data: png(40, 20) });
    assert.equal(page.uploads[0].address, PICTURE + "?object=DOC-1");
    assert.equal(page.uploads[0].form.get("file").type, "image/png");
    assert.equal(field.value, PATH + "9");
    assert.equal(dialog.node.open, false);
    assert.equal(page.confirms.length, 0);
});

test("an existing diagram is handed to the editor and replaced by its next version", async () => {
    const page = open();
    const field = page.field();

    field.value = PATH;
    field.querySelector("button").listeners.click();

    const dialog = page.dialog();

    await dialog.say({ event: "init" });
    assert.equal(page.sent.at(-1).xmlpng, "data:image/png;base64,AAAA");
    await dialog.say({ event: "load" });
    await dialog.say({ event: "save" });
    await dialog.say({ event: "export", data: png(40, 20) });
    assert.equal(new URL(page.uploads[0].address).searchParams.get("replaces"), new URL(PATH, "https://x").searchParams.get("id"));
});

test("a diagram that cannot be read is told before an empty one is offered", async () => {
    const page = open({ picture: false });
    const field = page.field();

    field.value = PATH;
    field.querySelector("button").listeners.click();

    const dialog = page.dialog();

    await dialog.say({ event: "init" });
    await dialog.say({ event: "load" });
    assert.equal(page.sent.at(-1).xml, "");
    assert.equal(dialog.note.textContent, page.texts.get("kleenestar.diagram:dialog.missing"));
    assert.equal(dialog.note.attributes.role, "alert");
});

test("whatever goes wrong while saving keeps the drawing and says why", async () => {
    const answers = [
        [png(1, 1), null, "empty"],
        ["data:image/svg+xml;base64,AAAA", null, "picture"],
        [undefined, null, "picture"],
        [png(9, 9), { ok: false, error: { status: 403 } }, "forbidden"],
        [png(9, 9), { ok: false, error: { status: 404 } }, "gone"],
        [png(9, 9), { ok: false, error: { status: 413 } }, "large"],
        [png(9, 9), { ok: false, error: { status: 0 } }, "failed"]
    ];
    let answer = null;
    const page = open({ answer: () => answer });
    const field = page.field();

    field.value = "";
    field.querySelector("button").listeners.click();

    const dialog = page.dialog();

    await dialog.say({ event: "init" });
    await dialog.say({ event: "load" });

    for (const [data, reply, key] of answers) {
        answer = reply;
        await dialog.say({ event: "save" });
        await dialog.say({ event: "export", data });
        assert.equal(dialog.note.textContent, page.texts.get("kleenestar.diagram:dialog." + key), key);
        assert.deepEqual([dialog.node.open, dialog.save.disabled, field.value], [true, false, ""], key);
    }

    answer = { ok: false, error: { status: 400 }, data: { error: "The server's reason" } };
    await dialog.say({ event: "save" });
    await dialog.say({ event: "export", data: png(9, 9) });
    assert.equal(dialog.note.textContent, "The server's reason");

    // a picture nobody asked for is not attached
    const count = page.uploads.length;

    await dialog.say({ event: "export", data: png(9, 9) });
    assert.equal(page.uploads.length, count);
});

test("changes are discarded only after a question, and an editor that does not start is told", async () => {
    const page = open();
    const field = page.field();

    field.value = "";
    field.querySelector("button").listeners.click();

    const dialog = page.dialog();

    page.timers.find((x) => x.delay === 60000).action();
    assert.equal(dialog.note.textContent, page.texts.get("kleenestar.diagram:dialog.start"));

    await dialog.say({ event: "init" });
    await dialog.say({ event: "load" });
    await dialog.say({ event: "autosave" });
    await dialog.say({ event: "exit" });
    assert.equal(dialog.node.open, true);
    assert.equal(page.confirms.length, 1);
    page.confirms[0].action();
    assert.equal(dialog.node.open, false);
    assert.equal(field.value, "");
    assert.equal(dialog.node.querySelector("iframe"), null);
});
