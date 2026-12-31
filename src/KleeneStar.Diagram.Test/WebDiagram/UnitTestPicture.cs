using KleeneStar.Core.WebPermission;
using KleeneStar.Diagram.WebDiagram;
using KleeneStar.Diagram.WWW.Api._1_.Editor;
using KleeneStar.Model.Entities;
using System.Text.Json;
using WebExpress.WebCore.WebMessage;
using ObjectEntity = KleeneStar.Model.Entities.Object;

namespace KleeneStar.Diagram.Test.WebDiagram
{
    /// <summary>
    /// Tests how a diagram is kept (<see cref="Picture"/>): as an attachment of its own, as the next
    /// version of the one that was edited, and not at all for a caller or a file that may not.
    /// </summary>
    [Collection("NonParallelTests")]
    public class UnitTestPicture
    {
        private static readonly Guid WorkspaceId = Guid.Parse("D1A60000-0000-4000-8000-000000000001");
        private static readonly Guid ClassId = Guid.Parse("D1A60000-0000-4000-8000-000000000002");
        private static readonly Guid LevelId = Guid.Parse("D1A60000-0000-4000-8000-000000000003");
        private static readonly Guid AuthorId = Guid.Parse("D1A60000-0000-4000-8000-000000000004");
        private static readonly Guid PageId = Guid.Parse("D1A60000-0000-4000-8000-000000000005");
        private static readonly Guid OtherId = Guid.Parse("D1A60000-0000-4000-8000-000000000006");
        private static readonly Guid SecretId = Guid.Parse("D1A60000-0000-4000-8000-000000000007");

        /// <summary>
        /// Seeds two pages, a third nobody may see, and an author.
        /// </summary>
        /// <param name="database">The per-test in-memory database name.</param>
        private static void Seed(string database)
        {
            DiagramHubFixture.Initialize(database);

            using var db = DiagramHubFixture.CreateDbContext(database);

            db.Workspaces.Add(new Workspace { Id = WorkspaceId, Key = "DOC", Name = "Docs", State = WorkspaceState.Active });
            db.Classes.Add(new Class { Id = ClassId, Name = "Page", WorkspaceId = WorkspaceId, Kind = ObjectKind.Document });
            db.SecurityLevels.Add(new SecurityLevel { Id = LevelId, Name = "Closed", ClassId = ClassId });
            db.Identities.Add(new Identity { Id = AuthorId, Name = "Author", UserName = "author", Email = "author@example.com", PasswordHash = "x" });
            db.Objects.Add(new ObjectEntity(PageId) { Key = "DOC-1", Summary = "Page", WorkspaceId = WorkspaceId, ClassId = ClassId, Kind = ObjectKind.Document });
            db.Objects.Add(new ObjectEntity(OtherId) { Key = "DOC-2", Summary = "Other", WorkspaceId = WorkspaceId, ClassId = ClassId, Kind = ObjectKind.Document });
            db.Objects.Add(new ObjectEntity(SecretId) { Key = "DOC-3", Summary = "Secret", WorkspaceId = WorkspaceId, ClassId = ClassId, Kind = ObjectKind.Document, SecurityLevelId = LevelId });
            db.SaveChanges();
        }

        /// <summary>
        /// Keeps a diagram and returns the answer.
        /// </summary>
        private static JsonElement Keep(Guid objectId, byte[] data, string replaces = null)
        {
            var response = Picture.Keep(CoreHub.ObjectManager.GetObject(objectId), data, replaces, null);

            Assert.IsType<ResponseOK>(response);

            return JsonDocument.Parse((byte[])response.Content).RootElement;
        }

        /// <summary>
        /// Tests that a diagram drawn anew is a file of its own, and that one that was edited is the next
        /// version of its file while the former one stays readable under its own id.
        /// </summary>
        [Fact]
        public void Versions()
        {
            Seed("DiagramVersions");

            using var identity = CoreHub.SessionManager.BeginIdentity(AuthorId);

            var first = Keep(PageId, Png.Create(400, 200));
            var second = Keep(PageId, Png.Create(100, 100));
            var edited = Keep(PageId, Png.Create(600, 200), first.GetProperty("id").GetString());

            Assert.NotEqual(first.GetProperty("name").GetString(), second.GetProperty("name").GetString());
            Assert.Equal(first.GetProperty("name").GetString(), edited.GetProperty("name").GetString());
            Assert.NotEqual(first.GetProperty("id").GetString(), edited.GetProperty("id").GetString());
            Assert.Equal((300, 100), (edited.GetProperty("width").GetInt32(), edited.GetProperty("height").GetInt32()));
            Assert.EndsWith(DiagramPicture.Extension, first.GetProperty("name").GetString());

            var former = CoreHub.AttachmentManager.GetAttachment(first.GetProperty("id").GetGuid());

            Assert.Equal(Png.Create(400, 200), former.Content);
            Assert.Equal("image/png", former.ContentType);
            Assert.Equal(2, CoreHub.AttachmentManager.GetVersions(PageId, former.FileName).Count());
        }

        /// <summary>
        /// Tests that a diagram another page shows, or a file that is no diagram, is never continued: what
        /// is saved becomes a diagram of the page itself.
        /// </summary>
        [Fact]
        public void ForeignPicture()
        {
            Seed("DiagramForeign");

            using var identity = CoreHub.SessionManager.BeginIdentity(AuthorId);

            var foreign = Keep(OtherId, Png.Create());
            var photo = CoreHub.AttachmentManager.Add(PageId, "photo.png", "image/png", Png.Create(chunk: null), null, null);

            Keep(PageId, Png.Create(), foreign.GetProperty("id").GetString());
            Keep(PageId, Png.Create(), photo.Id.ToString());
            Keep(PageId, Png.Create(), "no id");

            Assert.Single(CoreHub.AttachmentManager.GetAttachments(OtherId));
            Assert.Single(CoreHub.AttachmentManager.GetVersions(PageId, "photo.png"));
            Assert.Equal(4, CoreHub.AttachmentManager.GetAttachments(PageId).Select(x => x.FileName).Distinct().Count());
        }

        /// <summary>
        /// Tests that only a diagram within the limit is kept.
        /// </summary>
        [Fact]
        public void Files()
        {
            Seed("DiagramFiles");

            using var identity = CoreHub.SessionManager.BeginIdentity(AuthorId);

            var page = CoreHub.ObjectManager.GetObject(PageId);

            Assert.IsType<ResponseBadRequest>(Picture.Keep(page, null, null, null));
            Assert.IsType<ResponseBadRequest>(Picture.Keep(page, Png.Create(chunk: null), null, null));
            Assert.IsType<ResponseBadRequest>(Picture.Keep(page, "<script>"u8.ToArray(), null, null));
            Assert.IsType<ResponsePayloadTooLarge>(Picture.Keep(page, Png.Create(padding: DiagramPicture.MaxBytes), null, null));
            Assert.Empty(CoreHub.AttachmentManager.GetAttachments(PageId));
        }

        /// <summary>
        /// Tests that a page the caller may not see answers like one that does not exist, that a diagram on
        /// it is not found, and that a page closed to the caller takes none.
        /// </summary>
        [Fact]
        public void Permission()
        {
            const string Database = "DiagramPermission";

            Seed(Database);

            Attachment secret;

            using (CoreHub.SecurityLevelManager.BeginUnrestricted())
            {
                secret = CoreHub.AttachmentManager.Add(SecretId, "secret.drawio.png", "image/png", Png.Create(), null, null);
            }

            using (var db = DiagramHubFixture.CreateDbContext(Database))
            {
                // one grant closes the workspace to everybody it does not name
                db.PermissionAssignments.Add(new PermissionAssignment(Guid.NewGuid())
                {
                    Scope = PermissionScope.Workspace,
                    ScopeId = WorkspaceId.ToString(),
                    IdentityId = Guid.NewGuid(),
                    Policy = "workspace_view_policy"
                });
                db.SaveChanges();
            }

            var page = CoreHub.ObjectManager.GetObject(PageId);

            using var identity = CoreHub.SessionManager.BeginIdentity(AuthorId);

            Assert.Null(DiagramPicture.Find(secret.Id.ToString()));
            Assert.IsType<ResponseNotFound>(Picture.Keep(CoreHub.ObjectManager.GetObject(SecretId), Png.Create(), null, null));
            Assert.IsType<ResponseForbidden>(Picture.Keep(page, Png.Create(), null, null));
        }
    }
}
