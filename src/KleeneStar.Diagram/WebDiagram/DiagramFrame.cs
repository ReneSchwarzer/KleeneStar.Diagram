using WebExpress.WebCore.WebHtml;

namespace KleeneStar.Diagram.WebDiagram
{
    /// <summary>
    /// The page of the diagram editor, which the dialog of the add-on shows in a frame.
    /// </summary>
    internal static class DiagramFrame
    {
        /// <summary>
        /// What the page may do. It replaces the policy of the server for this answer.
        /// </summary>
        /// <remarks>
        /// <c>connect-src 'none'</c> and the missing foreign sources are what keeps the editor to
        /// itself: whatever its scripts would ask of another host, the browser refuses. The sandbox
        /// gives the page an origin of its own, so a diagram somebody prepared reaches neither the
        /// session nor the pages of the reader; it holds for the address opened directly as well.
        /// Files a user exports may be downloaded, and the editor may ask before it discards.
        /// </remarks>
        public const string ContentSecurityPolicy =
            "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; "
            + "connect-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'self'; sandbox allow-scripts allow-downloads allow-modals";

        /// <summary>
        /// Writes the page.
        /// </summary>
        /// <param name="assets">The address the files of the editor begin with, ending in a slash.</param>
        /// <param name="language">The language of the page, <c>de</c> or <c>en</c>.</param>
        /// <param name="title">The title, which names the frame.</param>
        /// <returns>The page.</returns>
        public static string Render(string assets, string language, string title)
        {
            var page = new HtmlElementRootHtml();

            page.AddUserAttribute("lang", language);
            page.Head.Title = title;
            page.Head.Base = assets;
            page.Head.CssLinks = ["styles/grapheditor.css"];
            page.Head.ScriptLinks = ["js/start.js", "js/editor.js", "js/run.js"];
            page.Body.Class = "geEditor geClassic";

            return page.ToString();
        }
    }
}
