var kleenestar = kleenestar || {}
kleenestar.diagram = kleenestar.diagram || {}

/**
 * The field of the add-on's settings that holds the diagram: its picture and the button that opens the
 * editor. Its value is the address of the picture, which is what the document stores.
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
     * uploaded to; one that has none - the dialog creating an object, a comment - belongs to no object
     * yet, even when the page behind it shows one.
     * @param {string} id - The id of the field, which begins with that of the editor.
     * @returns {string|null} The key or id of the object.
     */
    static objectOf(id) {
        const editor = document.getElementById(id.replace(/-addon-properties-[^-]*$/, ""));
        const address = editor && webexpress.webui.Controller.getInstanceByElement(editor)?.imageUploadUri;

        return address ? new URL(address, window.location.href).searchParams.get("object") : null;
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
        this._object = kleenestar.diagram.PictureField.objectOf(id);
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
     * Returns a text of the field.
     * @param {string} key - The key below field.
     * @returns {string} The text.
     */
    _t(key) {
        return webexpress.webui.I18N.translate("kleenestar.diagram:field." + key);
    }

    /**
     * Shows the diagram and what can be done with it.
     */
    _draw() {
        const { el } = kleenestar.core.EditorAddons;
        const has = kleenestar.diagram.PictureField.isPath(this._value);
        const text = this._t(has ? "edit" : "add");

        this._picture.hidden = !has;
        this._picture.replaceChildren(...(has ? [el("img", { src: this._value, alt: this._t("preview") })] : []));
        this._button.disabled = !this._object;
        // the label of the setting would take the place of what the button says
        this._button.setAttribute("aria-label", text);
        webexpress.webui.Icon.label(this._button, has ? "pen" : "plus", text);
        this._hint.textContent = this._object ? this._t("hint") : this._t("unsaved");
    }

    /**
     * Opens the diagram editor.
     */
    _open() {
        const { FRAME_META_NAME, PICTURE_META_NAME, isPath } = kleenestar.diagram.PictureField;
        const frame = kleenestar.core.EditorAddons.endpoint(FRAME_META_NAME);
        const target = kleenestar.core.EditorAddons.endpoint(PICTURE_META_NAME);

        if (!frame || !target || !this._object) {
            return;
        }

        const image = isPath(this._value) ? this._value : null;

        kleenestar.diagram.DialogCtrl.open({
            image,
            frame: this._address(frame, {
                lang: (document.documentElement.lang || "en").slice(0, 2),
                dark: document.documentElement.getAttribute("data-wx-theme") === "dark" ? "1" : "0"
            }),
            target: this._address(target, {
                object: this._object,
                replaces: image && new URL(image, window.location.href).searchParams.get("id")
            }),
            onSave: (picture) => {
                this._element.value = picture.uri;
                this._hint.textContent = this._t("saved");
            }
        });
    }

    /**
     * Adds parameters to an address.
     * @param {string} address - The address.
     * @param {object} parameters - The parameters; blank ones are left out.
     * @returns {string} The address.
     */
    _address(address, parameters) {
        const uri = new URL(address, window.location.href);

        Object.entries(parameters).filter(([, value]) => value).forEach(([name, value]) => uri.searchParams.set(name, value));

        return uri.toString();
    }
};
