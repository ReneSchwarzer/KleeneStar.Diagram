using KleeneStar.Core;
using KleeneStar.Diagram.WebDiagram;
using System.Text;
using WebExpress.WebCore.Internationalization;
using WebExpress.WebCore.WebAttribute;
using WebExpress.WebCore.WebMessage;
using WebExpress.WebCore.WebRestApi;

namespace KleeneStar.Diagram.WWW.Api._1_.Editor
{
    /// <summary>
    /// Delivers the page of the diagram editor (<c>/api/1/editor/frame?lang=&amp;dark=</c>).
    /// </summary>
    /// <remarks>
    /// An endpoint and no asset, because the page has to come with a policy of its own
    /// (<see cref="DiagramFrame.ContentSecurityPolicy"/>). It holds nothing of the installation:
    /// the diagram is handed over by the page that shows the frame.
    /// </remarks>
    [Title("kleenestar.diagram:frame.api.title")]
    [Cache]
    public sealed class Frame : IRestApi
    {
        /// <summary>
        /// Initializes a new instance of the class.
        /// </summary>
        public Frame()
        {
        }

        /// <summary>
        /// Answers the page.
        /// </summary>
        /// <param name="request">The request; <c>lang</c> and <c>dark</c> are read by the page itself.</param>
        /// <returns>The page with its policy.</returns>
        [Method(RequestMethod.GET)]
        public IResponse Get(IRequest request)
        {
            var response = Answer
            (
                CoreHub.ApplicationContext.Route.Concat("/kleenestar.diagram/assets/drawio/").ToUri().ToString().TrimEnd('/') + "/",
                request?.GetParameter("lang")?.Value,
                I18N.Translate(request, "kleenestar.diagram:frame.title")
            );

            return response;
        }

        /// <summary>
        /// Builds the answer.
        /// </summary>
        /// <param name="assets">The address the files of the editor begin with.</param>
        /// <param name="language">The language asked for.</param>
        /// <param name="title">The title of the page.</param>
        /// <returns>The answer.</returns>
        internal static IResponse Answer(string assets, string language, string title)
        {
            var response = new ResponseOK
            {
                Content = Encoding.UTF8.GetBytes(DiagramFrame.Render(assets, language == "de" ? "de" : "en", title))
            }
                .AddHeaderContentType("text/html; charset=utf-8");

            response.Header.CustomHeader["Content-Security-Policy"] = DiagramFrame.ContentSecurityPolicy;
            response.Header.CustomHeader["Referrer-Policy"] = "no-referrer";

            return response;
        }
    }
}
