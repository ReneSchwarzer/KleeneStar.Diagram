using KleeneStar.Core;
using WebExpress.WebApp.WebScope;
using WebExpress.WebApp.WebSection;
using WebExpress.WebCore.WebAttribute;
using WebExpress.WebCore.WebFragment;
using WebExpress.WebCore.WebHtml;
using WebExpress.WebUI.WebFragment;
using WebExpress.WebUI.WebPage;

namespace KleeneStar.Diagram.WebFragment.Diagram
{
    /// <summary>
    /// Tells the editor add-on <c>ks-diagram</c> (<c>Assets/js/editor/addons/diagram.js</c>) where the
    /// diagram editor is and where a diagram is kept, in two <c>meta</c> elements. The fragment
    /// itself renders nothing.
    /// </summary>
    /// <remarks>
    /// On every page, as the core names the addresses of its add-ons
    /// (<c>EditorAddonMetaFragment</c>): a document is edited on all of them.
    /// </remarks>
    [Section<SectionContentPrimary>]
    [Scope<IScopeGeneral>]
    [Scope<IScopeAdmin>]
    [Cache]
    public sealed class DiagramAddonMetaFragment : FragmentControlPanel
    {
        /// <summary>
        /// The name of the meta element carrying the address of the diagram editor.
        /// </summary>
        public const string FrameMetaName = "kleenestar.diagram.frame";

        /// <summary>
        /// The name of the meta element carrying the address a diagram is sent to.
        /// </summary>
        public const string PictureMetaName = "kleenestar.diagram.picture";

        /// <summary>
        /// Initializes a new instance of the class.
        /// </summary>
        /// <param name="fragmentContext">The context of the fragment.</param>
        public DiagramAddonMetaFragment(IFragmentContext fragmentContext)
            : base(fragmentContext)
        {
        }

        /// <summary>
        /// Writes the meta elements and renders nothing.
        /// </summary>
        /// <param name="renderContext">The render context.</param>
        /// <param name="visualTree">The visual tree.</param>
        /// <returns>Always <see langword="null"/>.</returns>
        public override IHtmlNode Render(IRenderControlContext renderContext, IVisualTreeControl visualTree)
        {
            var frame = CoreHub.GetUri<global::KleeneStar.Diagram.WWW.Api._1_.Editor.Frame>()?.ToString();
            var picture = CoreHub.GetUri<global::KleeneStar.Diagram.WWW.Api._1_.Editor.Picture>()?.ToString();

            if (!string.IsNullOrEmpty(frame) && !string.IsNullOrEmpty(picture))
            {
                visualTree?.AddMeta(FrameMetaName, frame);
                visualTree?.AddMeta(PictureMetaName, picture);
            }

            return null;
        }
    }
}
