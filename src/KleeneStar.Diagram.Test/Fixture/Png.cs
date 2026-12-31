using System.Buffers.Binary;
using System.Text;

namespace KleeneStar.Diagram.Test
{
    /// <summary>
    /// Writes the frame of a PNG: the chunks a diagram is told by, without a picture one could look at.
    /// </summary>
    internal static class Png
    {
        /// <summary>
        /// Builds a file.
        /// </summary>
        /// <param name="width">The width in pixels.</param>
        /// <param name="height">The height in pixels.</param>
        /// <param name="chunk">The type of the chunk carrying the drawing; null for a picture without one.</param>
        /// <param name="padding">Bytes of picture data.</param>
        /// <returns>The file.</returns>
        public static byte[] Create(uint width = 400, uint height = 200, string chunk = "tEXt", int padding = 16)
        {
            var header = new byte[13];

            BinaryPrimitives.WriteUInt32BigEndian(header, width);
            BinaryPrimitives.WriteUInt32BigEndian(header.AsSpan(4), height);

            return
            [
                0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
                .. Chunk("IHDR", header),
                .. chunk is null ? [] : Chunk(chunk, Encoding.ASCII.GetBytes("mxfile\0%3Cmxfile%3E%3C%2Fmxfile%3E")),
                .. Chunk("IDAT", new byte[padding]),
                .. Chunk("IEND", [])
            ];
        }

        /// <summary>
        /// Builds a chunk; nobody here reads its checksum.
        /// </summary>
        private static byte[] Chunk(string type, byte[] data)
        {
            var length = new byte[4];

            BinaryPrimitives.WriteInt32BigEndian(length, data.Length);

            return [.. length, .. Encoding.ASCII.GetBytes(type), .. data, 0, 0, 0, 0];
        }
    }
}
