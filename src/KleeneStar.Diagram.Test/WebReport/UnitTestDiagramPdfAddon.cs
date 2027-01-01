using KleeneStar.Diagram.WebReport;
using KleeneStar.Model.Entities;
using WebExpress.WebUI.WebPdf;
using WebExpress.WebUI.WebPdf.Element;
using ObjectEntity = KleeneStar.Model.Entities.Object;

namespace KleeneStar.Diagram.Test.WebReport
{
    /// <summary>
    /// Tests a diagram on paper (<see cref="DiagramPdfAddon"/>).
    /// </summary>
    [Collection("NonParallelTests")]
    public class UnitTestDiagramPdfAddon
    {
        private static readonly Guid LevelId = Guid.Parse("D1A60000-0000-4000-8000-000000000023");

        /// <summary>
        /// Converts the add-on as the export does.
        /// </summary>
        private static PdfBlockElementImage[] Convert(string image, string width = "", string align = "left")
        {
            return
            [
                .. new DiagramPdfAddon().ConvertBlock(new PdfBlockElementPlugin("ks-diagram", new Dictionary<string, string>
                {
                    ["image"] = image, ["alt"] = "How it works", ["width"] = width, ["align"] = align
                })).Cast<PdfBlockElementImage>()
            ];
        }

        /// <summary>
        /// Tests that the picture is printed in the size it was drawn in or in the share of the line, and
        /// that a diagram the reader may not see, or an address that names none, prints nothing.
        /// </summary>
        [Fact]
        public void Picture()
        {
            const string Database = "DiagramPdf";

            DiagramHubFixture.Initialize(Database);

            var workspaceId = Guid.NewGuid();
            var classId = Guid.NewGuid();
            var pageId = Guid.NewGuid();
            var secretId = Guid.NewGuid();

            using (var db = DiagramHubFixture.CreateDbContext(Database))
            {
                db.Workspaces.Add(new Workspace { Id = workspaceId, Key = "DOC", Name = "Docs", State = WorkspaceState.Active });
                db.Classes.Add(new Class { Id = classId, Name = "Page", WorkspaceId = workspaceId, Kind = ObjectKind.Document });
                db.SecurityLevels.Add(new SecurityLevel { Id = LevelId, Name = "Closed", ClassId = classId });
                db.Objects.Add(new ObjectEntity(pageId) { Key = "DOC-1", Summary = "Page", WorkspaceId = workspaceId, ClassId = classId, Kind = ObjectKind.Document });
                db.Objects.Add(new ObjectEntity(secretId) { Key = "DOC-2", Summary = "Secret", WorkspaceId = workspaceId, ClassId = classId, Kind = ObjectKind.Document, SecurityLevelId = LevelId });
                db.SaveChanges();
            }

            Attachment open;
            Attachment secret;
            Attachment photo;

            using (CoreHub.SecurityLevelManager.BeginUnrestricted())
            {
                open = CoreHub.AttachmentManager.Add(pageId, "a.drawio.png", "image/png", Png.Create(400, 200), null, null);
                photo = CoreHub.AttachmentManager.Add(pageId, "photo.png", "image/png", Png.Create(chunk: null), null, null);
                secret = CoreHub.AttachmentManager.Add(secretId, "b.drawio.png", "image/png", Png.Create(), null, null);
            }

            var natural = Assert.Single(Convert($"/kleenestar/attachments/preview?id={open.Id}"));

            Assert.Equal(open.Content, natural.Data);
            Assert.Equal("How it works", natural.AltText);
            Assert.Equal(150f, natural.Width);
            Assert.Equal(PdfTextAlign.Left, natural.Align);

            var half = Assert.Single(Convert($"/kleenestar/attachments/preview?id={open.Id}", "50", "right"));

            Assert.Equal(241f, half.Width);
            Assert.Equal(PdfTextAlign.Right, half.Align);

            // the text does not flow around it on paper, the side stays
            Assert.Equal(PdfTextAlign.Left, Assert.Single(Convert($"/kleenestar/attachments/preview?id={open.Id}", "50", "wrap-left")).Align);
            Assert.Equal(PdfTextAlign.Right, Assert.Single(Convert($"/kleenestar/attachments/preview?id={open.Id}", "50", "wrap-right")).Align);

            // a number to the parser, but no width
            Assert.Equal(150f, Assert.Single(Convert($"/kleenestar/attachments/preview?id={open.Id}", "NaN")).Width);

            Assert.Empty(Convert($"/kleenestar/attachments/preview?id={secret.Id}"));
            Assert.Empty(Convert($"/kleenestar/attachments/preview?id={photo.Id}"));
            Assert.Empty(Convert($"/kleenestar/attachments/preview?id={Guid.NewGuid()}"));
            Assert.Empty(Convert("https://example.com/picture.png"));
            Assert.Empty(Convert(""));
        }
    }
}
