using KleeneStar.Core;
using KleeneStar.Model.Entities;
using System;
using System.Buffers.Binary;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace KleeneStar.Diagram.WebDiagram
{
    /// <summary>
    /// The file a diagram is kept in: a PNG whose text chunk <c>mxfile</c> carries the drawing.
    /// </summary>
    public static class DiagramPicture
    {
        /// <summary>
        /// The largest file accepted, in bytes.
        /// </summary>
        public const int MaxBytes = 10 * 1024 * 1024;

        /// <summary>
        /// How many pixels of the file stand for one of the drawing, in each direction. The add-on
        /// asks the editor for this scale, so a diagram stays sharp on a dense screen and on paper.
        /// </summary>
        public const int Scale = 2;

        /// <summary>
        /// The end of the name of every diagram, by which other programs know it too.
        /// </summary>
        public const string Extension = ".drawio.png";

        private static readonly byte[] _signature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

        /// <summary>
        /// Returns whether a file is a PNG that carries a drawing.
        /// </summary>
        /// <param name="content">The file. May be null.</param>
        /// <returns>True for a diagram.</returns>
        public static bool IsDiagram(byte[] content)
        {
            if (content is null || !content.AsSpan().StartsWith(_signature))
            {
                return false;
            }

            var rest = content.AsSpan(_signature.Length);

            // a chunk is its length, its type, its data and a checksum
            while (rest.Length >= 12)
            {
                var length = BinaryPrimitives.ReadUInt32BigEndian(rest);

                if (length > rest.Length - 12)
                {
                    return false;
                }

                var type = rest.Slice(4, 4);
                var data = rest.Slice(8, (int)length);

                if ((type.SequenceEqual("tEXt"u8) || type.SequenceEqual("zTXt"u8)) && data.StartsWith("mxfile\0"u8))
                {
                    return true;
                }

                rest = rest[(12 + (int)length)..];
            }

            return false;
        }

        /// <summary>
        /// Returns the size a diagram is shown in, in pixels of the page.
        /// </summary>
        /// <param name="content">The file.</param>
        /// <returns>The width and the height, at least one pixel each; null when the file is no PNG.</returns>
        public static (int Width, int Height)? Size(byte[] content)
        {
            // the first chunk holds width and height
            if (content is null || content.Length < 24 || !content.AsSpan().StartsWith(_signature))
            {
                return null;
            }

            return
            (
                (int)Math.Clamp(BinaryPrimitives.ReadUInt32BigEndian(content.AsSpan(16)) / Scale, 1, int.MaxValue),
                (int)Math.Clamp(BinaryPrimitives.ReadUInt32BigEndian(content.AsSpan(20)) / Scale, 1, int.MaxValue)
            );
        }

        /// <summary>
        /// Reads a diagram, narrowed by what the reader may see.
        /// </summary>
        /// <param name="id">The id of the attachment, as text.</param>
        /// <returns>The attachment; null when there is none, when its object is not visible or when it is no diagram.</returns>
        public static Attachment Find(string id)
        {
            var attachment = Guid.TryParse(id, out var attachmentId) ? CoreHub.AttachmentManager.GetAttachment(attachmentId) : null;

            return attachment is not null && CoreHub.ObjectManager.GetObject(attachment.ObjectId) is not null && IsDiagram(attachment.Content)
                ? attachment
                : null;
        }

        /// <summary>
        /// Returns a name no file of the object carries yet: a file of the same name would become a
        /// version of a diagram that has nothing to do with it.
        /// </summary>
        /// <param name="name">The name without its extension.</param>
        /// <param name="taken">The names of the files of the object.</param>
        /// <returns>The name.</returns>
        public static string FreeName(string name, IEnumerable<string> taken)
        {
            var names = taken.ToHashSet(StringComparer.OrdinalIgnoreCase);
            var candidate = name + Extension;

            for (var number = 2; names.Contains(candidate); number++)
            {
                candidate = string.Create(CultureInfo.InvariantCulture, $"{name} ({number}){Extension}");
            }

            return candidate;
        }
    }
}
