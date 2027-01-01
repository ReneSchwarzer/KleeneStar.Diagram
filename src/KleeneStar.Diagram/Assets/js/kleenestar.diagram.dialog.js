var kleenestar = kleenestar || {}
kleenestar.diagram = kleenestar.diagram || {}

/**
 * The dialog a diagram is drawn in. It shows the diagram editor in a frame and speaks draw.io's embed
 * protocol with it: JSON over postMessage, nothing else.
 *
 * The frame is sandboxed without an origin of its own choosing, so its scripts reach neither the page nor
 * the session. What it sends is taken as data only: the picture is checked by the server before it is kept.
 *
 * A diagram travels as one PNG that carries its drawing. The dialog reads it for the frame, which may not
 * read anything itself, and attaches the new one to the object.
 */
kleenestar.diagram.DialogCtrl = class extends webexpress.webui.ModalCtrl {
    /**
     * How many pixels of the picture stand for one of the drawing; DiagramPicture.Scale on the server.
     */
    static SCALE = 2;

    /**
     * The margin around the drawing, in its pixels.
     */
    static BORDER = 8;

    /**
     * How long the editor may take to answer, in milliseconds.
     */
    static TIMEOUT = 60000;

    _abort = new AbortController();
    _state = "loading";
    _changed = false;
    _timer = null;
    _confirm = null;

    /**
     * Opens the dialog.
     * @param {object} options - What is drawn.
     * @param {string} options.frame - The address of the diagram editor.
     * @param {string} options.target - The address the diagram is sent to.
     * @param {string|null} options.image - The address of the diagram to change, null for a new one.
     * @param {string} options.hint - What becomes of the diagram, for the author to know before saving.
     * @param {(picture: object) => void} options.onSave - Receives { id, name, uri, width, height }.
     * @returns {kleenestar.diagram.DialogCtrl} The dialog.
     */
    static open(options) {
        const dialog = new this(options);

        dialog.openerIcon = webexpress.webui.Icon.create(options.image ? "pen" : "diagram-project");
        dialog.show();

        return dialog;
    }

    /**
     * Constructor
     * @param {object} options - What is drawn, see open.
     */
    constructor(options) {
        super(kleenestar.diagram.DialogCtrl._build(options));

        this._options = options;
        this._frame = this._element.querySelector("iframe");
        this._note = this._element.querySelector(".ks-diagram-note");
        this._saveButton = this._element.querySelector(".ks-diagram-save");
        this._saveButton.addEventListener("click", () => this._save());
        this._element.addEventListener("close", () => this._end());

        window.addEventListener("message", (event) => this._receive(event), { signal: this._abort.signal });

        this._wait("start");
        this._frame.src = options.frame;
    }

    /**
     * Returns a text of the dialog.
     * @param {string} key - The key below dialog.
     * @returns {string} The text.
     */
    static t(key) {
        return webexpress.webui.I18N.translate("kleenestar.diagram:dialog." + key);
    }

    /**
     * Builds the element of the dialog.
     * @param {object} options - What is drawn, see open.
     * @returns {HTMLDialogElement} The element, part of the page.
     */
    static _build(options) {
        const { el } = kleenestar.core.EditorAddons;
        const save = el("button", { type: "button", class: "btn btn-primary ks-diagram-save", disabled: "" });

        webexpress.webui.Icon.label(save, "floppy-disk", webexpress.webui.I18N.translate("webexpress.webui:save"));

        return document.body.appendChild(el("dialog",
            { class: "ks-diagram-dialog", "data-size": "modal-fullscreen", "data-close-label": webexpress.webui.I18N.translate("webexpress.webui:cancel") },
            el("div", { class: "wx-modal-header" }, this.t(options.image ? "edit" : "add")),
            el("div", { class: "wx-modal-content" },
                el("p", { class: "ks-diagram-note", role: "status" }, this.t("loading")),
                el("iframe", { title: this.t("frame"), sandbox: "allow-scripts allow-downloads allow-modals", referrerpolicy: "no-referrer", "data-fill": "true" })),
            el("footer", {}, el("p", { class: "ks-diagram-hint form-text" }, options.hint), save)));
    }

    /**
     * Closes the dialog, after asking when the diagram was changed.
     */
    hide() {
        if (!this._changed || !this._element.open) {
            super.hide();
            return;
        }

        const t = kleenestar.diagram.DialogCtrl.t;

        this._confirm ??= new webexpress.webui.ModalConfirm();
        this._confirm.confirmation(t("discard.title"), t("discard.text"), () => {
            this._changed = false;
            this.hide();
        }, { confirmLabel: t("discard"), icon: "trash" });
        this._confirm.show();
    }

    /**
     * Takes a message of the diagram editor.
     * @param {MessageEvent} event - The message; those of any other window are left alone.
     */
    _receive(event) {
        if (event.source !== this._frame.contentWindow) {
            return;
        }

        let message = null;

        try {
            message = JSON.parse(event.data);
        } catch {
            return;
        }

        switch (message?.event) {
            case "init":
                this._load();
                break;
            case "load":
                if (this._state === "loading") {
                    this._ready();
                }
                break;
            case "autosave":
                this._changed = true;
                break;
            case "save":
                this._export();
                break;
            case "export":
                if (this._state === "saving") {
                    this._store(message.data);
                }
                break;
            case "exit":
                this.hide();
                break;
        }
    }

    /**
     * Sends a message to the diagram editor. The frame has no origin a message could be bound to.
     * @param {object} message - The message.
     */
    _send(message) {
        this._frame.contentWindow?.postMessage(JSON.stringify(message), "*");
    }

    /**
     * Hands the diagram to the editor once that is there.
     */
    async _load() {
        const image = this._options.image;
        const picture = image ? await this._read(image) : null;

        if (this._abort.signal.aborted) {
            return;
        }

        this._missing = image && !picture;
        this._send({ action: "load", autosave: 1, ...(picture ? { xmlpng: picture } : { xml: "" }) });
    }

    /**
     * Reads a picture of this installation.
     * @param {string} address - Its path.
     * @returns {Promise<string|null>} The picture as a data address; null when it cannot be read.
     */
    async _read(address) {
        try {
            const response = await fetch(address, { credentials: "same-origin", signal: this._abort.signal });

            if (!response.ok || !(response.headers.get("content-type") || "").startsWith("image/png")) {
                return null;
            }

            const picture = await response.blob();

            return await new Promise((resolve) => {
                const reader = new FileReader();

                reader.onload = () => resolve(reader.result);
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(picture);
            });
        } catch {
            return null;
        }
    }

    /**
     * Lets the author save, and tells when the former diagram could not be read.
     */
    _ready() {
        window.clearTimeout(this._timer);

        this._state = "ready";
        this._saveButton.disabled = false;
        this._element.removeAttribute("aria-busy");
        this._tell(this._missing ? "missing" : null, this._missing);
    }

    /**
     * Asks the editor to finish what is being typed and to hand over the diagram.
     */
    _save() {
        this._send({ action: "invokeAction", actionName: "save" });
    }

    /**
     * Asks the editor for the picture.
     */
    _export() {
        if (this._state !== "ready") {
            return;
        }

        const { SCALE, BORDER } = kleenestar.diagram.DialogCtrl;

        this._state = "saving";
        this._changed = true;
        this._saveButton.disabled = true;
        this._element.setAttribute("aria-busy", "true");
        this._tell("saving");
        this._wait("picture");
        // without a background of its own the page behind it, dark or light, would shine through
        this._send({ action: "export", format: "xmlpng", scale: SCALE, border: BORDER, background: "#ffffff" });
    }

    /**
     * Attaches the picture to the object and closes the dialog.
     * @param {string} picture - The picture as a data address.
     */
    async _store(picture) {
        const bytes = kleenestar.diagram.DialogCtrl._bytes(picture);

        window.clearTimeout(this._timer);

        if (!bytes) {
            this._fail("picture");
            return;
        }

        const view = new DataView(bytes.buffer);

        // draw.io answers a single pixel when there is nothing to draw
        if (view.getUint32(16) <= 1 && view.getUint32(20) <= 1) {
            this._fail("empty");
            return;
        }

        const body = new FormData();

        body.append("file", new Blob([bytes], { type: "image/png" }), "diagram.drawio.png");

        const result = await webexpress.webui.Transport.upload(this._options.target, body, { signal: this._abort.signal });

        if (this._abort.signal.aborted) {
            return;
        }

        if (!result.ok || !result.data?.uri) {
            this._fail({ 403: "forbidden", 404: "gone", 413: "large" }[result.error?.status] || "failed", result.data?.error);
            return;
        }

        this._changed = false;
        this._options.onSave(result.data);
        this.hide();
    }

    /**
     * Returns the content of a PNG.
     * @param {string} picture - The picture as a data address.
     * @returns {Uint8Array|null} The bytes; null when it is none.
     */
    static _bytes(picture) {
        const [, content] = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(picture ?? "")) || [];

        if (!content) {
            return null;
        }

        const bytes = Uint8Array.from(window.atob(content), (x) => x.charCodeAt(0));

        return bytes.length > 24 ? bytes : null;
    }

    /**
     * Tells why something went wrong and lets the author go on drawing.
     * @param {string} key - The key of the reason.
     * @param {string} [reason] - The reason the server gave, which goes first.
     */
    _fail(key, reason) {
        this._ready();
        this._tell(key, true, reason);
    }

    /**
     * Shows a line above the editor.
     * @param {string|null} key - The key of the text, null for none.
     * @param {boolean} [warning=false] - Whether the author has to know.
     * @param {string} [text] - The text itself, if there is one already.
     */
    _tell(key, warning = false, text = null) {
        this._note.hidden = !key;
        this._note.setAttribute("role", warning ? "alert" : "status");
        this._note.classList.toggle("ks-diagram-warning", !!warning);
        this._note.textContent = key ? text || kleenestar.diagram.DialogCtrl.t(key) : "";
    }

    /**
     * Gives the editor time to answer.
     * @param {string} key - The key of the text shown when it does not.
     */
    _wait(key) {
        window.clearTimeout(this._timer);

        this._element.setAttribute("aria-busy", "true");
        this._timer = window.setTimeout(() => {
            if (this._state === "saving") {
                this._fail(key);
            } else {
                this._element.removeAttribute("aria-busy");
                this._tell(key, true);
            }
        }, kleenestar.diagram.DialogCtrl.TIMEOUT);
    }

    /**
     * Ends everything the dialog started and takes it off the page.
     */
    _end() {
        window.clearTimeout(this._timer);
        this._abort.abort();
        this._frame.remove();
        // the question whether to discard is still closing itself, and the dialog fading out
        window.setTimeout(() => {
            this._confirm?.destroy();
            this._element.remove();
            this.destroy();
        }, 1000);
    }
};
