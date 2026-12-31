using KleeneStar.Core;
using KleeneStar.Core.WebAttribute;
using KleeneStar.Core.WebPermissions;
using KleeneStar.Core.WebRestApi;
using KleeneStar.Diagram.WebDiagram;
using KleeneStar.Model.Entities;
using System;
using System.Linq;
using WebExpress.WebCore.Internationalization;
using WebExpress.WebCore.WebAttribute;
using WebExpress.WebCore.WebMessage;
using WebExpress.WebCore.WebParameter;
using WebExpress.WebCore.WebRestApi;
using WebExpress.WebCore.WebUri;

namespace KleeneStar.Diagram.WWW.Api._1_.Editor
{
    /// <summary>
    /// Keeps the diagrams of an object
    /// (<c>POST /api/1/editor/picture?object={key or id}&amp;replaces={attachment}</c>).
    /// </summary>
    /// <remarks>
    /// <para>
    /// A diagram is an attachment, so it is as visible as the object and stands on its attachment
    /// card. A diagram drawn anew is a file of its own; one that was edited becomes the next version
    /// of its file. Every version keeps its address, so a document shows the version it was saved
    /// with: what is changed in a draft appears when the draft is published.
    /// </para>
    /// <para>
    /// The file has to be a PNG carrying a drawing. What it is called is decided here.
    /// </para>
    /// </remarks>
    [Title("kleenestar.diagram:picture.api.title")]
    [Cache]
    [WriteScope(AccessTokenScope.WriteTickets)]
    public sealed class Picture : IRestApi
    {
        /// <summary>
        /// Initializes a new instance of the class.
        /// </summary>
        public Picture()
        {
        }

        /// <summary>
        /// Attaches the diagram to the object.
        /// </summary>
        /// <param name="request">The request carrying the diagram as a multipart file.</param>
        /// <returns><c>{ id, name, uri, width, height }</c>, or why it was refused.</returns>
        [Method(RequestMethod.POST)]
        public IResponse Create(IRequest request)
        {
            return Keep
            (
                EditorAddonApi.Object(request, "object"),
                (request as Request)?.Parameters.OfType<ParameterFile>().FirstOrDefault()?.Data,
                EditorAddonApi.Parameter(request, "replaces"),
                request
            );
        }

        /// <summary>
        /// Attaches a diagram to an object.
        /// </summary>
        /// <param name="object">The object; null when there is none the caller may see.</param>
        /// <param name="data">The file.</param>
        /// <param name="replaces">The id of the diagram that was edited; null for a new one.</param>
        /// <param name="request">The request, for the caller and the language.</param>
        /// <returns><c>{ id, name, uri, width, height }</c>, or why it was refused.</returns>
        internal static IResponse Keep(Model.Entities.Object @object, byte[] data, string replaces, IRequest request)
        {
            if (@object is null)
            {
                return new ResponseNotFound();
            }

            if (!ContentAuthorization.MayWrite(@object, request, typeof(ObjectAttachPermission)))
            {
                return new ResponseForbidden();
            }

            if (data?.Length > DiagramPicture.MaxBytes)
            {
                return new ResponsePayloadTooLarge();
            }

            if (!DiagramPicture.IsDiagram(data) || DiagramPicture.Size(data) is not { } size)
            {
                return EditorAddonApi.Refuse(I18N.Translate(request, "kleenestar.diagram:picture.invalid"));
            }

            var former = DiagramPicture.Find(replaces);
            var identityId = CoreHub.SessionManager.GetCurrentIdentityId(request);
            var attachment = CoreHub.AttachmentManager.Add
            (
                @object.Id,
                // a document copied from another object shows that object's diagram: edited here, it
                // becomes one of this object
                former?.ObjectId == @object.Id
                    ? former.FileName
                    : DiagramPicture.FreeName
                    (
                        I18N.Translate(request, "kleenestar.diagram:picture.name"),
                        CoreHub.AttachmentManager.GetAttachments(@object.Id).Select(x => x.FileName)
                    ),
                "image/png",
                data,
                null,
                identityId == Guid.Empty ? null : identityId
            );

            return attachment is null
                ? new ResponseBadRequest()
                : EditorAddonApi.Json(new
                {
                    attachment.Id,
                    Name = attachment.FileName,
                    Uri = Address(attachment),
                    size.Width,
                    size.Height
                });
        }

        /// <summary>
        /// Returns the path a document shows the diagram from. It carries no host, because the
        /// installation may be reached under another name later.
        /// </summary>
        /// <param name="attachment">The attachment.</param>
        /// <returns>The path; null without a running host.</returns>
        private static string Address(Attachment attachment)
        {
            var uri = CoreHub.ComponentHub?.SitemapManager is null
                ? null
                : CoreHub.GetUri<global::KleeneStar.Core.WWW.Attachments.Preview>()?.Add(new UriQuery("id", attachment.Id.ToString()))?.ToString();

            return Uri.TryCreate(uri, UriKind.Absolute, out var absolute) && absolute.Scheme.StartsWith("http", StringComparison.Ordinal)
                ? absolute.PathAndQuery
                : uri;
        }
    }
}
