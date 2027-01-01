using KleeneStar.Diagram.WebDiagram;
using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using WebExpress.WebCore.WebAttribute;
using WebExpress.WebUI.WebPdf;
using WebExpress.WebUI.WebPdf.Element;

namespace KleeneStar.Diagram.WebReport
{
    /// <summary>
    /// The editor add-on <c>ks-diagram</c> on paper: the picture of the diagram, in the width and at
    /// the side the author chose. A diagram the reader may not see is left out.
    /// </summary>
    [Name("ks-diagram")]
    public sealed partial class DiagramPdfAddon : IPdfPlugin
    {
        /// <summary>
        /// The width of an A4 page between its margins, in points, which a share of the width
        /// refers to. A picture is never set wider than what holds it.
        /// </summary>
        private const float LineWidth = 482f;

        /// <summary>
        /// Returns the picture.
        /// </summary>
        /// <param name="element">The add-on.</param>
        /// <returns>The blocks of the PDF; none without a diagram.</returns>
        public IEnumerable<PdfBlockElement> ConvertBlock(PdfBlockElementPlugin element)
        {
            var image = Value(element, "image");
            var attachment = image is null ? null : DiagramPicture.Find(IdOfAddress().Match(image).Groups[1].Value);

            if (attachment is null || DiagramPicture.Size(attachment.Content) is not { } size)
            {
                return [];
            }

            return
            [
                new PdfBlockElementImage
                {
                    Data = attachment.Content,
                    AltText = Value(element, "alt"),
                    // a pixel of the page is three quarters of a point; "NaN" is a number to the parser,
                    // and would leave the rest of the page without a place
                    Width = float.TryParse(Value(element, "width"), out var share) && float.IsFinite(share) ? LineWidth * Math.Clamp(share, 1, 100) / 100 : size.Width * 0.75f,
                    // on paper no text flows around a picture, it keeps its side
                    Align = Value(element, "align") switch
                    {
                        "center" => PdfTextAlign.Center,
                        "right" or "wrap-right" => PdfTextAlign.Right,
                        _ => PdfTextAlign.Left
                    }
                }
            ];
        }

        /// <summary>
        /// Reads a setting of the add-on.
        /// </summary>
        /// <param name="element">The add-on.</param>
        /// <param name="name">The name of the setting.</param>
        /// <returns>The setting; null when it is blank.</returns>
        private static string Value(PdfBlockElementPlugin element, string name)
        {
            return element.Parameters.TryGetValue(name, out var value) && !string.IsNullOrWhiteSpace(value) ? value.Trim() : null;
        }

        /// <summary>
        /// Finds the attachment in the address a document shows a diagram from.
        /// </summary>
        /// <returns>The expression.</returns>
        [GeneratedRegex(@"[?&]id=([0-9a-fA-F-]{36})(?:[&#]|$)")]
        private static partial Regex IdOfAddress();
    }
}
