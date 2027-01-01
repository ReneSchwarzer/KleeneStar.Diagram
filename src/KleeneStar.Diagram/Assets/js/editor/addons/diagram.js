var kleenestar = kleenestar || {}
kleenestar.diagram = kleenestar.diagram || {}

/**
 * Registers ks-diagram as an editor add-on: a diagram drawn in the editor of draw.io. The document stores
 * the address of its picture, an attachment of the page, and how it is placed; the drawing itself is part
 * of the picture. Shown is a picture and nothing else, so a reader loads no diagram editor.
 *
 * The core reads the settings image, alt, width and align by these names to show the picture while this
 * plugin is not active (editor/addons/missing.js, PicturePdfAddon).
 */
webexpress.webui.EditorAddOns.register("ks-diagram", {
    label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.label"),
    description: webexpress.webui.I18N.translate("kleenestar.diagram:addon.description"),
    icon: "diagram-project",
    type: "block",
    category: kleenestar.core.EditorAddons.category,
    properties: [
        { name: "image", label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.image"), type: "text", default: "", create: (id) => kleenestar.diagram.PictureField.create(id) },
        { name: "alt", label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.alt"), type: "text", default: "" },
        {
            name: "width", label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.width"), type: "select", default: "",
            options: ["", "25", "50", "75", "100"].map((value) => ({ value, label: value ? value + " %" : webexpress.webui.I18N.translate("kleenestar.diagram:addon.width.natural") }))
        },
        {
            name: "align", label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.align"), type: "select", default: "left",
            options: ["left", "center", "right"].map((value) => ({ value, label: webexpress.webui.I18N.translate("kleenestar.diagram:addon.align." + value) }))
        }
    ],
    build: (data) => {
        const addons = kleenestar.core.EditorAddons;
        const image = String(data?.image ?? "").trim();
        const width = ["25", "50", "75", "100"].includes(String(data?.width)) ? data.width : null;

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
