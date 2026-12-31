using KleeneStar.Diagram.WebDiagram;
using KleeneStar.Diagram.WWW.Api._1_.Editor;
using System.Text;
using System.Text.RegularExpressions;

namespace KleeneStar.Diagram.Test.WebDiagram
{
    /// <summary>
    /// Tests the page of the diagram editor (<see cref="Frame"/>): what it may do and what it is made of.
    /// </summary>
    public class UnitTestFrame
    {
        /// <summary>
        /// Tests that the answer forbids the page every connection, every foreign source and the origin of
        /// the installation. Without these the editor would be kept offline by its settings alone.
        /// </summary>
        [Fact]
        public void Policy()
        {
            var response = Frame.Answer("/kleenestar/kleenestar.diagram/assets/drawio/", "de", "Diagrammeditor");
            var policy = response.Header.CustomHeader["Content-Security-Policy"].Split("; ").ToDictionary(x => x.Split(' ')[0], x => x.Split(' ')[1..]);

            Assert.Equal(["'none'"], policy["default-src"]);
            Assert.Equal(["'none'"], policy["connect-src"]);
            Assert.Equal(["'none'"], policy["form-action"]);
            Assert.Equal(["'self'"], policy["script-src"]);
            Assert.Equal(["'self'"], policy["frame-ancestors"]);
            Assert.DoesNotContain("allow-same-origin", policy["sandbox"]);
            Assert.DoesNotContain(policy.Values.SelectMany(x => x), x => x.Contains("http") || x == "*" || x == "'unsafe-eval'");
            Assert.StartsWith("text/html", response.Header.ContentType);
        }

        /// <summary>
        /// Tests that the page names files the plugin has, holds no script of its own, which the policy
        /// would refuse, and escapes what it is given.
        /// </summary>
        [Fact]
        public void Page()
        {
            var page = Encoding.UTF8.GetString((byte[])Frame.Answer("/a/", "de", "<b>").Content);
            var files = Regex.Matches(page, "<(?:script|link)[^>]*(?:src|href)=\"([^\"]+)\"").Select(x => x.Groups[1].Value).ToList();
            var embedded = typeof(KleeneStarPlugin).Assembly.GetManifestResourceNames().Select(x => x.Replace('\\', '/')).ToList();

            Assert.Equal(["js/start.js", "js/editor.js", "js/run.js", "styles/grapheditor.css"], files);
            Assert.All(files, x => Assert.Contains($"KleeneStar.Diagram.Assets.drawio/{x}", embedded));
            Assert.Contains("<base href=\"/a/\"", page);
            Assert.Contains("lang=\"de\"", page);
            Assert.DoesNotContain("<b>", page);
            Assert.DoesNotMatch("<script[^>]*>[^<]", page);
            Assert.Contains("lang=\"en\"", Encoding.UTF8.GetString((byte[])Frame.Answer("/a/", "\"><script>", "x").Content));
        }
    }
}
