using KleeneStar.Diagram.WebDiagram;

namespace KleeneStar.Diagram.Test.WebDiagram
{
    /// <summary>
    /// Tests how the file of a diagram is told apart, measured and named (<see cref="DiagramPicture"/>).
    /// </summary>
    public class UnitTestDiagramPicture
    {
        /// <summary>
        /// Tests that a PNG carrying a drawing is a diagram, and that nothing else is: no other picture,
        /// no other file, no file that breaks off.
        /// </summary>
        [Fact]
        public void IsDiagram()
        {
            Assert.True(DiagramPicture.IsDiagram(Png.Create()));
            Assert.True(DiagramPicture.IsDiagram(Png.Create(chunk: "zTXt")));

            Assert.False(DiagramPicture.IsDiagram(null));
            Assert.False(DiagramPicture.IsDiagram([]));
            Assert.False(DiagramPicture.IsDiagram(Png.Create(chunk: null)));
            Assert.False(DiagramPicture.IsDiagram(Png.Create(chunk: "iTXt")));
            Assert.False(DiagramPicture.IsDiagram(Png.Create()[..40]));
            Assert.False(DiagramPicture.IsDiagram("<svg>mxfile\0</svg>"u8.ToArray()));
        }

        /// <summary>
        /// Tests that a chunk claiming more than the file holds is no diagram and ends the reading.
        /// </summary>
        [Fact]
        public void BrokenLength()
        {
            var file = Png.Create();

            file[8] = 0xFF;

            Assert.False(DiagramPicture.IsDiagram(file));
        }

        /// <summary>
        /// Tests that a diagram is shown in the size it was drawn in, half of its pixels.
        /// </summary>
        [Fact]
        public void Size()
        {
            Assert.Equal((200, 100), DiagramPicture.Size(Png.Create(400, 200)));
            Assert.Equal((1, 1), DiagramPicture.Size(Png.Create(1, 1)));
            Assert.Null(DiagramPicture.Size([1, 2, 3]));
            Assert.Null(DiagramPicture.Size(null));
        }

        /// <summary>
        /// Tests that a new diagram never takes the name of another file, in whatever case it is written.
        /// </summary>
        [Fact]
        public void FreeName()
        {
            Assert.Equal("diagram.drawio.png", DiagramPicture.FreeName("diagram", []));
            Assert.Equal("diagram (3).drawio.png", DiagramPicture.FreeName("diagram", ["DIAGRAM.drawio.png", "diagram (2).drawio.png", null]));
        }
    }
}
