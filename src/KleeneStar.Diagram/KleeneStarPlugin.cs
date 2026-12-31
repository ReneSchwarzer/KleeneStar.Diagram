using KleeneStar.Core;
using WebExpress.WebCore.WebAttribute;
using WebExpress.WebCore.WebPlugin;

namespace KleeneStar.Diagram
{
    /// <summary>
    /// Plugin entry point of the diagrams: the editor add-on <c>ks-diagram</c>, which draws a
    /// diagram in the editor of draw.io and shows it as a picture in the text.
    /// </summary>
    /// <remarks>
    /// <para>
    /// The diagram editor is part of the plugin (<c>Assets/drawio</c>): nothing is loaded from
    /// another host, neither when the plugin is built nor when a diagram is drawn. It holds the
    /// parts of draw.io that are under open licenses only; <c>Assets/drawio/NOTICE.txt</c> lists
    /// them, <c>tools/drawio</c> assembles them.
    /// </para>
    /// <para>
    /// A diagram is an attachment of the object: a PNG that carries its drawing inside, so every
    /// reader, the PDF and any other program show it without the plugin.
    /// </para>
    /// </remarks>
    [Name("kleenestar.diagram:plugin.name")]
    [Description("kleenestar.diagram:plugin.description")]
    [Icon("/assets/img/kleenestar.diagram.svg")]
    [Application<KleeneStarApplication>()]
    [Dependency("webexpress.webapp")]
    [Dependency("kleenestar.core")]
    public sealed class KleeneStarPlugin : IPlugin
    {
        /// <summary>
        /// Initializes a new instance of the class. Invoked by WebExpress via reflection.
        /// </summary>
        public KleeneStarPlugin()
        {
        }

        /// <summary>
        /// Starts nothing: the add-on lives in the pages.
        /// </summary>
        public void Run()
        {
        }

        /// <summary>
        /// Releases nothing.
        /// </summary>
        public void Dispose()
        {
        }
    }
}
