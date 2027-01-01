using WebExpress.WebCore.WebAttribute;
using WebExpress.WebCore.WebInclude;

namespace KleeneStar.Diagram.WebInclude
{
    /// <summary>
    /// Includes the editor add-on <c>ks-diagram</c>, its dialog, what the editor does with diagrams,
    /// its style and the client translations it registers with.
    /// </summary>
    /// <remarks>
    /// Every page, like the add-ons of the core (<c>IncludeEditorAddonsScript</c>), whose helpers
    /// the script uses: the includes of a plugin follow those of the plugins it depends on. The
    /// diagram editor itself is not among them, it is loaded when a diagram is drawn.
    /// </remarks>
    [Asset("/assets/css/kleenestar.diagram.css")]
    [Asset("/assets/js/i18n/en.js")]
    [Asset("/assets/js/i18n/de.js")]
    [Asset("/assets/js/kleenestar.diagram.dialog.js")]
    [Asset("/assets/js/kleenestar.diagram.field.js")]
    [Asset("/assets/js/editor/addons/diagram.js")]
    [Asset("/assets/js/editor/plugins/diagram.js")]
    public sealed class IncludeDiagramEditorAddonScript : IInclude
    {
    }
}
