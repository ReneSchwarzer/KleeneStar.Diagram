using KleeneStar.Core.WebAttribute;
using KleeneStar.Model.Entities;
using System.Reflection;
using WebExpress.WebCore.WebRestApi;

namespace KleeneStar.Diagram.Test.WebIdentity
{
    /// <summary>
    /// Tests which endpoints of the plugin a personal access token may write through, and with which scope.
    /// That a token without the scope is refused is tested in the core (<c>UnitTestAccessTokenWriteScope</c>).
    /// </summary>
    public class UnitTestDiagramWriteScope
    {
        /// <summary>
        /// The endpoints name the scope of their area; every endpoint not listed is closed to the writes of
        /// a token.
        /// </summary>
        [Fact]
        public void EndpointsNameTheScopeOfTheirArea()
        {
            var actual = typeof(KleeneStarPlugin).Assembly.GetTypes()
                .Where(x => x.IsClass && x.IsSealed && x.IsPublic && typeof(IRestApi).IsAssignableFrom(x))
                .Select(x => $"{x.Name} {x.GetCustomAttribute<WriteScopeAttribute>(false)?.Scope}".Trim())
                .Order(StringComparer.Ordinal);

            Assert.Equal(["Frame", "Picture " + AccessTokenScope.WriteTickets], actual);
        }
    }
}
