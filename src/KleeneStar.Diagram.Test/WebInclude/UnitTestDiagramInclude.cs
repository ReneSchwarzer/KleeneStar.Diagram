using KleeneStar.Diagram.WebInclude;
using System.Reflection;
using System.Text.RegularExpressions;
using WebExpress.WebCore.WebAttribute;
using WebExpress.WebUI.WebIcon;

namespace KleeneStar.Diagram.Test.WebInclude
{
    /// <summary>
    /// Tests the files the pages are given: that they exist, that their icons do, and that their texts
    /// are there in both languages.
    /// </summary>
    public class UnitTestDiagramInclude
    {
        private static readonly Assembly _assembly = typeof(KleeneStarPlugin).Assembly;

        /// <summary>
        /// Reads an embedded file.
        /// </summary>
        /// <param name="assembly">The assembly holding it.</param>
        /// <param name="ending">The end of its name.</param>
        /// <returns>The text.</returns>
        private static string Read(Assembly assembly, string ending)
        {
            using var reader = new StreamReader(assembly.GetManifestResourceStream(assembly.GetManifestResourceNames().Single(x => x.Replace('\\', '/').EndsWith(ending))));

            return reader.ReadToEnd();
        }

        /// <summary>
        /// Returns the scripts of the add-on.
        /// </summary>
        private static string[] Scripts()
        {
            return [.. new[] { "editor/addons/diagram.js", "editor/plugins/diagram.js", "kleenestar.diagram.dialog.js", "kleenestar.diagram.field.js" }.Select(x => Read(_assembly, x))];
        }

        /// <summary>
        /// Returns the texts of a language of the scripts.
        /// </summary>
        private static Dictionary<string, string> Texts(string language)
        {
            return Regex.Matches(Read(_assembly, $"js/i18n/{language}.js"), "^    \"([^\"]+)\": \"([^\"]+)\"", RegexOptions.Multiline)
                .ToDictionary(x => x.Groups[1].Value, x => x.Groups[2].Value);
        }

        /// <summary>
        /// Tests that every included file is shipped, the texts before the scripts that read them.
        /// </summary>
        [Fact]
        public void Files()
        {
            var assets = typeof(IncludeDiagramEditorAddonScript).GetCustomAttributesData()
                .Where(x => x.AttributeType == typeof(AssetAttribute))
                .Select(x => (string)x.ConstructorArguments[0].Value)
                .ToList();

            Assert.Equal(7, assets.Count);
            Assert.All(assets, x => Assert.NotEmpty(Read(_assembly, x["/assets/".Length..])));
        }

        /// <summary>
        /// Tests that the scripts name icons the icon set has: another is drawn as a filled square.
        /// </summary>
        [Fact]
        public void Icons()
        {
            var known = Regex.Matches(Read(typeof(IconPen).Assembly, "webexpress.webui.icon.css"), @"\.wx-icon-light-([a-z0-9-]+)").Select(x => x.Groups[1].Value).ToHashSet();
            var used = new[] { "diagram-project", "pen", "plus", "floppy-disk", "trash" };

            Assert.All(used, x => Assert.Contains(x, known));
            Assert.All(used, x => Assert.Contains(Scripts(), y => y.Contains($"\"{x}\"")));
        }

        /// <summary>
        /// Tests that both languages have the same texts and that every text is used.
        /// </summary>
        [Fact]
        public void Languages()
        {
            var english = Texts("en");
            var scripts = string.Concat(Scripts());

            Assert.Equal(english.Keys.Order(), Texts("de").Keys.Order());
            // a key is written whole or with its last part, or its first parts, computed
            Assert.All(english.Keys, x => Assert.True(scripts.Contains($"\"{x[(x.IndexOf('.') + 1)..]}\"") || scripts.Contains($":{x}\"") || scripts.Contains($":{x[..(x.LastIndexOf('.') + 1)]}\""), x));
        }

        /// <summary>
        /// Tests that the server's texts are there in both languages.
        /// </summary>
        [Fact]
        public void ServerTexts()
        {
            var keys = new[] { "en", "de" }
                .Select(x => Read(_assembly, "Internationalization." + x).Split('\n').Where(y => y.Contains('=')).Select(y => y.Split('=')[0].Trim()).Order().ToArray())
                .ToArray();

            Assert.Equal(7, keys[0].Length);
            Assert.Equal(keys[0], keys[1]);
        }
    }
}
