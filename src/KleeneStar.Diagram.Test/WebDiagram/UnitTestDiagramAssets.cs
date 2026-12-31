using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text.RegularExpressions;
using System.Xml.Linq;

namespace KleeneStar.Diagram.Test.WebDiagram
{
    /// <summary>
    /// Tests what is shipped with the plugin: the parts of draw.io under open licenses, their notices, and
    /// nothing that would ask another host.
    /// </summary>
    public class UnitTestDiagramAssets
    {
        private const string Prefix = "KleeneStar.Diagram.Assets.drawio/";

        /// <summary>
        /// Returns the files of the diagram editor.
        /// </summary>
        private static Dictionary<string, string> Files()
        {
            var assembly = typeof(KleeneStarPlugin).Assembly;

            return assembly.GetManifestResourceNames()
                .Where(x => x.Replace('\\', '/').StartsWith(Prefix))
                .ToDictionary(x => x.Replace('\\', '/')[Prefix.Length..], x =>
                {
                    using var reader = new StreamReader(assembly.GetManifestResourceStream(x));

                    return reader.ReadToEnd();
                });
        }

        /// <summary>
        /// Returns the folder of the repository.
        /// </summary>
        private static string Root([CallerFilePath] string file = null)
        {
            return Path.GetFullPath(Path.Combine(Path.GetDirectoryName(file), "..", "..", ".."));
        }

        /// <summary>
        /// Tests that the folders draw.io offers under terms of their own are not there: a new version of
        /// the editor must not bring them along.
        /// </summary>
        [Fact]
        public void Libraries()
        {
            var files = Files();

            Assert.Equal(["LICENSE.txt", "NOTICE.txt", "images", "js", "mxgraph", "styles"], files.Keys.Select(x => x.Split('/')[0]).Distinct().Order(StringComparer.Ordinal));
            Assert.Equal(["js/editor.js", "js/run.js", "js/start.js"], files.Keys.Where(x => x.EndsWith(".js")).Order(StringComparer.Ordinal));

            var editor = files["js/editor.js"];
            var parts = Regex.Matches(editor, @"^/\* ---- draw\.io: (\S+) ---- \*/$", RegexOptions.Multiline).Select(x => x.Groups[1].Value).ToList();

            Assert.NotEmpty(parts);
            Assert.DoesNotContain(parts, x => Regex.IsMatch(x, "^(shapes|stencils|img|templates|math4?|connect)/|js/shapes-|js/stencils|Sidebar-|(Drive|GitHub|GitLab|Trello)(Client|File|Library)|P2P|cryptojs|elk|mermaid|plantuml|orgchart|vsdx|gliffy", RegexOptions.IgnoreCase));
            Assert.DoesNotContain("<shapes name=\"mxgraph.", editor);
        }

        /// <summary>
        /// Tests that the changes are told and that every part names its license.
        /// </summary>
        [Fact]
        public void Notices()
        {
            var files = Files();

            Assert.Contains("MODIFIED", files["js/editor.js"][..1500]);
            Assert.Contains("Apache License", files["LICENSE.txt"]);

            foreach (var part in new[] { "draw.io", "mxRuler", "DOMPurify", "pako", "zlib", "rough", "perfect-freehand", "spin.js" })
            {
                Assert.Contains(part, files["NOTICE.txt"], StringComparison.OrdinalIgnoreCase);
            }
        }

        /// <summary>
        /// Tests that the package carries the licenses the editor is delivered with, and its own.
        /// </summary>
        [Fact]
        public void PackageLicenses()
        {
            var files = Files();
            var folder = Path.Combine(Root(), "licenses");

            Assert.Equal(files["LICENSE.txt"], File.ReadAllText(Path.Combine(folder, "draw.io.lic")));
            Assert.Equal(files["NOTICE.txt"], File.ReadAllText(Path.Combine(folder, "third-party-notices.lic")));
            Assert.Equal(Normalize(File.ReadAllText(Path.Combine(Root(), "LICENSE"))), Normalize(File.ReadAllText(Path.Combine(folder, "KleeneStar.Diagram.lic"))));

            static string Normalize(string text) => text.Replace("\r\n", "\n");
        }

        /// <summary>
        /// Tests that the package describes the plugin that is built: its version, its folder, its icon.
        /// </summary>
        [Fact]
        public void Specification()
        {
            var package = XDocument.Load(Path.Combine(Root(), "KleeneStar.Diagram.spec")).Root;
            var version = typeof(KleeneStarPlugin).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>().InformationalVersion.Split('+')[0];

            Assert.Equal("KleeneStar.Diagram", package.Element("id").Value);
            Assert.Equal(version, package.Element("version").Value);
            Assert.True(Directory.Exists(Path.Combine(Root(), package.Element("plugin").Value)));
            Assert.True(File.Exists(Path.Combine(Root(), package.Element("plugin").Value, package.Element("icon").Value)));
            Assert.True(File.Exists(Path.Combine(Root(), package.Element("readme").Value)));
        }

        /// <summary>
        /// Tests that the settings the editor starts with switch every service off.
        /// </summary>
        [Fact]
        public void Offline()
        {
            var start = Files()["js/start.js"];

            foreach (var setting in new[] { "offline: \"1\"", "stealth: \"1\"", "lockdown: \"1\"", "local: \"1\"", "gapi: \"0\"", "db: \"0\"", "od: \"0\"", "gh: \"0\"", "gl: \"0\"", "tr: \"0\"", "window.EXPORT_URL = null" })
            {
                Assert.Contains(setting, start);
            }

            Assert.DoesNotContain("http://", start);
            Assert.DoesNotContain("https://", start);
        }
    }
}
