![KleeneStar](https://raw.githubusercontent.com/kleenestar-project/.github/main/docs/assets/img/banner.png)

# KleeneStar.Diagram - Diagrams in Texts

**KleeneStar.Diagram** is an optional plugin that draws diagrams in the texts of **KleeneStar** with the editor of [draw.io](https://github.com/jgraph/drawio). It is not part of the KleeneStar host: an installation that wants it installs the package.

## What It Offers

- **An editor add-on** - *Diagram* (`ks-diagram`) in the add-on library of every document, blog post and description: flowcharts, UML, entity relationships and free shapes.
- **Works without the internet** - the diagram editor is part of the package. Nothing is loaded from another host, neither when the plugin is built or installed nor when a diagram is drawn, and the browser is told to refuse every such attempt.
- **Open licenses only** - the parts of draw.io that come under terms of their own (shape, stencil, icon and template libraries) are left out.
- **A diagram is a picture** - a PNG that carries its drawing, kept as an attachment of the page. Readers, the PDF and other programs show it without the plugin, and draw.io opens it.
- **Versions** - an edited diagram is the next version of its file; a document keeps showing the version it was saved with.

## Installing

A Release build writes the package described by `KleeneStar.Diagram.spec`. The repository is cloned beside the workspace folder `KleeneStar`, which holds the repositories of the host (its `install.sh` and `install.ps1` create it); the project references name that folder:

```
git clone -b develop https://github.com/ReneSchwarzer/KleeneStar.Diagram.git
dotnet build KleeneStar/KleeneStar/src/KleeneStar -c Release
dotnet build KleeneStar.Diagram/src/KleeneStar.Diagram -c Release
```

Copy `KleeneStar.Diagram/pkg/Release/KleeneStar.Diagram.<version>.wxp` into the `packages` folder of the server. There is nothing to configure. The host and the package have to come from the same state of the sources. The first build provides the packager, which is part of every WebExpress host; packing runs on Windows.

Removing the package in the package administration removes the add-on. The diagrams stay attachments of their pages, the texts go on showing them as pictures, and they keep the add-on for the day the plugin is back. The same holds while the package is deactivated.

## For Developers

| Path                                   | Content
|----------------------------------------|--------------------------------------------------------------
| `KleeneStar.Diagram.spec`              | The WebExpress package
| `licenses`                             | The licenses the package carries
| `tools/drawio`                         | Assembles the diagram editor from the sources of draw.io
| `src/KleeneStar.Diagram/Assets/drawio` | The assembled editor, committed
| `src/KleeneStar.Diagram/Assets/js`     | The add-on, its dialog and the field of its settings
| `src/KleeneStar.Diagram/WebDiagram`    | The file of a diagram and the page of the editor
| `src/KleeneStar.Diagram/WebReport`     | The diagram in the PDF
| `src/KleeneStar.Diagram/WWW`           | The endpoints
| `src/KleeneStar.Diagram.Test`          | Tests

```
dotnet build KleeneStar.Diagram/src/KleeneStar.Diagram.slnx
KleeneStar.Diagram/src/KleeneStar.Diagram.Test/bin/Debug/net11.0/KleeneStar.Diagram.Test.exe
node --test KleeneStar.Diagram/src/KleeneStar.Diagram.Test/Assets/editor.addon.diagram.test.mjs
```

The concept is in [docs/kleenestar.diagram.md](docs/kleenestar.diagram.md).

## Legal & Licensing

**KleeneStar.Diagram** is released under the `MIT License`. The diagram editor in `src/KleeneStar.Diagram/Assets/drawio` is a modified part of draw.io under the `Apache License 2.0`, together with libraries under `MIT`, `BSD-3-Clause`, `Zlib` and `Apache-2.0`; `NOTICE.txt` beside it lists them all. draw.io is a trademark of its owner; this project is not affiliated with it.

# AI transparency notice

Parts of this software, its documentation, and its assets were created with the assistance of AI-based tools, including large language models. AI-assisted contributions are reviewed by the project maintainer before they are included.
