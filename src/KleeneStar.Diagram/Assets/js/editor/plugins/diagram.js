/**
 * What the editor does with diagrams beside the library of add-ons, which offers them: a double click opens
 * one again, as the pen of its frame does.
 */
webexpress.webui.EditorPlugins.register("ks-diagram", 4100, {
    /**
     * Opens the diagram editor with a double click.
     * @param {object} editor - The editor.
     */
    init: function (editor) {
        const surface = editor.getEditorElement();

        editor.listen(surface, "dblclick", (event) => {
            const frame = event.target.closest?.('[data-addon-id="ks-diagram"]');

            // the buttons of the frame have a task of their own
            if (frame && surface.contains(frame) && !event.target.closest("button") && !editor.disabled && editor._addonPlugin) {
                event.preventDefault();
                editor._addonPlugin._openContentForNode(editor, frame);
            }
        });
    }
});
