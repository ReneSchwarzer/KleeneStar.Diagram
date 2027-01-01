var kleenestar = kleenestar || {}
kleenestar.diagram = kleenestar.diagram || {}

/**
 * The field of the add-on's settings that holds the diagram: its picture and the button that opens the
 * editor. Its value is the address of the picture, which is what the document stores. An author who opens
 * the editor with the pen of the add-on or a double click does not see it, only one who cannot draw yet.
 */
kleenestar.diagram.PictureField = class {
    /**
     * The meta element naming the page of the diagram editor.
     */
    static FRAME_META_NAME = "kleenestar.diagram.frame";

    /**
     * The meta element naming the endpoint a diagram is sent to.
     */
    static PICTURE_META_NAME = "kleenestar.diagram.picture";

    /**
     * Returns whether an address is a path of this installation, the only one a diagram is read from.
     * A browser drops tabs and line breaks from an address, so "/<tab>/host" would be another host.
     * @param {string} address - The address.
     * @returns {boolean} True for a path.
     */
    static isPath(address) {
        return /^\/(?![/\\])[^\t\n\r]*$/.test(String(address ?? ""));
    }

    /**
     * Returns the object an editor writes for. The editor knows it from the address its pictures are
     * uploaded to; one that has none - the dialog creating an object - belongs to no object yet, even
     * when the page behind it shows one.
     * @param {HTMLElement|null} editor - The element of the editor.
     * @returns {string|null} The key or id of the object.
     */
    static objectOf(editor) {
        const address = editor && webexpress.webui.Controller.getInstanceByElement(editor)?.imageUploadUri;

        return address ? new URL(address, window.location.href).searchParams.get("object") : null;
    }

    /**
     * Returns the object an editor comments on. The editor of a comment takes no uploads, but the
     * control around it knows the thread it writes to, /comments/<key>. The page does not always name
     * the object: a preview beside a list is shown without its head.
     * @param {HTMLElement|null} editor - The element of the editor.
     * @returns {string|null} The key of the object; null for an editor that writes no comment.
     */
    static commentedBy(editor) {
        const thread = editor && webexpress.webui.Controller.getClosestInstance(editor)?.useService?.("data")?.baseUri;
        const key = thread && new URL(thread, window.location.href).pathname.match(/\/comments\/([^/]+)\/?$/)?.[1];

        return key ? decodeURIComponent(key) : null;
    }

    /**
     * Returns what a diagram of an editor is attached to, and what the author has to know about that.
     * @param {HTMLElement|null} editor - The element of the editor.
     * @returns {object} The key or id of the object, null for none yet, and the text ({ object, hint }).
     */
    static place(editor) {
        const commented = this.commentedBy(editor);
        const object = this.objectOf(editor) ?? commented;

        // an attachment reaches everyone who sees the object, an internal comment does not
        return { object, hint: this.t(!object ? "unsaved" : commented ? "hint.comment" : "hint") };
    }

    /**
     * Opens the diagram editor.
     * @param {HTMLElement|null} editor - The element of the editor the diagram is drawn for.
     * @param {string} image - The address of the diagram to change; blank for a new one.
     * @param {(picture: object) => void} onSave - Receives { id, name, uri, width, height }.
     * @returns {kleenestar.diagram.DialogCtrl|null} The dialog; null where no diagram can be drawn.
     */
    static draw(editor, image, onSave) {
        const { object, hint } = this.place(editor);
        const frame = kleenestar.core.EditorAddons.endpoint(this.FRAME_META_NAME);
        const target = kleenestar.core.EditorAddons.endpoint(this.PICTURE_META_NAME);

        if (!frame || !target || !object) {
            return null;
        }

        const current = this.isPath(image) ? image : null;

        return kleenestar.diagram.DialogCtrl.open({
            image: current,
            hint,
            frame: this.address(frame, {
                lang: (document.documentElement.lang || "en").slice(0, 2),
                dark: document.documentElement.getAttribute("data-wx-theme") === "dark" ? "1" : "0"
            }),
            target: this.address(target, {
                object,
                replaces: current && new URL(current, window.location.href).searchParams.get("id")
            }),
            onSave
        });
    }

    /**
     * Adds parameters to an address.
     * @param {string} address - The address.
     * @param {object} parameters - The parameters; blank ones are left out.
     * @returns {string} The address.
     */
    static address(address, parameters) {
        const uri = new URL(address, window.location.href);

        Object.entries(parameters).filter(([, value]) => value).forEach(([name, value]) => uri.searchParams.set(name, value));

        return uri.toString();
    }

    /**
     * Returns a text of the field.
     * @param {string} key - The key below field.
     * @returns {string} The text.
     */
    static t(key) {
        return webexpress.webui.I18N.translate("kleenestar.diagram:field." + key);
    }

    /**
     * Builds the field.
     * @param {string} id - The id the label of the setting points at.
     * @returns {HTMLElement} The element, read and filled through its value.
     */
    static create(id) {
        return new this(id)._element;
    }

    /**
     * Constructor
     * @param {string} id - The id the label of the setting points at.
     */
    constructor(id) {
        const { el } = kleenestar.core.EditorAddons;

        this._value = "";
        // the id begins with that of the editor
        this._editor = document.getElementById(id.replace(/-addon-properties-[^-]*$/, ""));
        this._hint = el("div", { id: id + "-hint", class: "form-text" });
        this._picture = el("div", { class: "ks-diagram-preview" });
        this._button = el("button", { type: "button", id, class: "btn btn-secondary", "aria-describedby": this._hint.id });
        this._element = el("div", { class: "ks-diagram-field" }, this._picture, this._button, this._hint);

        this._button.addEventListener("click", () => this._open());

        Object.defineProperty(this._element, "value", {
            get: () => this._value,
            set: (value) => {
                this._value = String(value ?? "");
                this._draw();
            }
        });
    }

    /**
     * Shows the diagram and what can be done with it.
     */
    _draw() {
        const { el } = kleenestar.core.EditorAddons;
        const { PictureField } = kleenestar.diagram;
        const { object, hint } = PictureField.place(this._editor);
        const has = PictureField.isPath(this._value);
        const text = PictureField.t(has ? "edit" : "add");

        this._picture.hidden = !has;
        this._picture.replaceChildren(...(has ? [el("img", { src: this._value, alt: PictureField.t("preview") })] : []));
        this._button.disabled = !object;
        // the label of the setting would take the place of what the button says
        this._button.setAttribute("aria-label", text);
        webexpress.webui.Icon.label(this._button, has ? "pen" : "plus", text);
        this._hint.textContent = hint;
    }

    /**
     * Opens the diagram editor.
     */
    _open() {
        const { PictureField } = kleenestar.diagram;

        PictureField.draw(this._editor, this._value, (picture) => {
            this._element.value = picture.uri;
            this._hint.textContent = PictureField.t("saved");
        });
    }
};

/**
 * The field of the add-on's settings that holds the size: a slider like the one of a picture, whose left
 * end is the size the diagram was drawn in and the rest a share of the line. Its value is what the
 * document stores, the share in percent or nothing for the size of the drawing.
 */
kleenestar.diagram.SizeField = class {
    /**
     * The left end of the slider, one step below the smallest share.
     */
    static ORIGINAL = "15";

    /**
     * Returns a width if it is a share of the line the style sheet of the framework knows: 20 to 100 in
     * steps of five.
     * @param {string} width - The width a document names.
     * @returns {string} The share; blank for the size of the drawing.
     */
    static share(width) {
        const text = String(width ?? "");

        return /^([2-9][05]|100)$/.test(text) ? text : "";
    }

    /**
     * Builds the field.
     * @param {string} id - The id the label of the setting points at.
     * @returns {HTMLElement} The element, read and filled through its value.
     */
    static create(id) {
        const { el } = kleenestar.core.EditorAddons;
        const input = el("input", { type: "range", id, class: "form-range", min: this.ORIGINAL, max: "100", step: "5" });
        const output = el("output", { for: id });
        const field = el("div", { class: "wx-editor-range ks-diagram-size" }, input, output);
        const show = () => {
            const text = field.value ? field.value + " %" : webexpress.webui.I18N.translate("webexpress.webui:editor.image.size.original");

            output.textContent = text;
            input.setAttribute("aria-valuetext", text);
        };

        Object.defineProperty(field, "value", {
            get: () => this.share(input.value),
            set: (value) => {
                input.value = this.share(value) || this.ORIGINAL;
                show();
            }
        });
        input.addEventListener("input", show);

        return field;
    }
};
