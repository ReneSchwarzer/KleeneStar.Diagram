var kleenestar = kleenestar || {}
kleenestar.diagram = kleenestar.diagram || {}

/**
 * Registers ks-diagram as an editor add-on: a diagram drawn in the editor of draw.io. The document stores
 * the address of its picture, an attachment of the page, and how it is placed; the drawing itself is part
 * of the picture. Shown is a picture and nothing else, so a reader loads no diagram editor.
 *
 * The core reads the settings image, alt, width and align by these names to show the picture while this
 * plugin is not active (editor/addons/missing.js, PicturePdfAddon).
 *
 * The pen of its frame opens the diagram editor at once, and so do a double click (editor/plugins/diagram.js)
 * and the library for a new diagram. Where the diagram stands and how large it is lies behind the gear.
 */
webexpress.webui.EditorAddOns.register("ks-diagram", {
    label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.label"),
    description: webexpress.webui.I18N.translate("kleenestar.diagram:addon.description"),
    icon: "diagram-project",
    type: "block",
    category: kleenestar.core.EditorAddons.category,
    properties: [
        { name: "image", label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.image"), type: "text", default: "", content: true, create: (id) => kleenestar.diagram.PictureField.create(id) },
        { name: "alt", label: webexpress.webui.I18N.translate("webexpress.webui:editor.image.alt.label"), type: "text", default: "" },
        // placed like the framework's image carousel, with the text flowing around it if wanted
        ...(webexpress.webui.EditorAddOns.get("carousel")?.properties ?? []).filter((prop) => prop.name === "align"),
        // sized like a picture of the text
        { name: "width", label: webexpress.webui.I18N.translate("webexpress.webui:editor.image.size.label"), default: "", create: (id) => kleenestar.diagram.SizeField.create(id) }
    ],
    // on a page that is not saved yet there is nothing to attach a diagram to, which the field tells
    edit: ({ editor, data, save }) => kleenestar.diagram.PictureField.draw(editor._element, data.image, (picture) => save({ image: picture.uri })) ?? false,
    build: (data) => {
        const addons = kleenestar.core.EditorAddons;
        const image = String(data?.image ?? "").trim();
        const width = kleenestar.diagram.SizeField.share(data?.width) || null;

        // the framework lets the text flow around the block; within it the picture needs no place then
        return addons.el("div", { class: "ks-diagram wx-kleenestar-addon-diagram", "data-align": ["center", "right"].includes(data?.align) ? data.align : null },
            kleenestar.diagram.PictureField.isPath(image)
                ? addons.el("img", { src: image, alt: String(data?.alt ?? "").trim() || webexpress.webui.I18N.translate("kleenestar.diagram:addon.label"), "data-width": width })
                : addons.note(webexpress.webui.I18N.translate("kleenestar.diagram:addon.none")));
    }
});

/**
 * A diagram in a text: shows it in the size it was drawn in, and says so when it cannot be shown.
 */
kleenestar.diagram.DiagramAddonCtrl = class extends webexpress.webui.Ctrl {
    /**
     * Constructor
     * @param {HTMLElement} element - The DOM element associated with the instance.
     */
    constructor(element) {
        super(element);

        const image = element.querySelector("img");

        if (!image) {
            return;
        }

        image.addEventListener("load", () => this._size(image));
        image.addEventListener("error", () => this._gone());

        // the picture may have come before the controller
        if (image.complete) {
            image.naturalWidth > 0 ? this._size(image) : this._gone();
        }
    }

    /**
     * Shows the picture in the size of the drawing, unless the author chose a share of the line.
     * @param {HTMLImageElement} image - The picture.
     */
    _size(image) {
        if (!image.dataset.width) {
            image.width = Math.max(1, Math.round(image.naturalWidth / kleenestar.diagram.DialogCtrl.SCALE));
        }
    }

    /**
     * Says that the diagram was deleted or may not be seen.
     */
    _gone() {
        kleenestar.core.EditorAddons.quiet(this._element, webexpress.webui.I18N.translate("kleenestar.diagram:addon.gone"));
    }
};

// register the class in the controller
webexpress.webui.Controller.registerClass("wx-kleenestar-addon-diagram", kleenestar.diagram.DiagramAddonCtrl);
