![KleeneStar](https://raw.githubusercontent.com/kleenestar-project/.github/main/docs/assets/img/banner.png)

# KleeneStar Diagrams

**KleeneStar.Diagram** (plugin id `kleenestar.diagram`) adds the editor add-on *Diagram* (`ks-diagram`) to the texts of KleeneStar. The diagram is drawn in the editor of draw.io, which the plugin brings along.

The plugin is optional. The KleeneStar host does not reference it, and neither the solution, the container image nor the install scripts of KleeneStar know it; it is installed as the package `KleeneStar.Diagram.spec` describes. It depends on the core only and changes nothing in it.

## A diagram is an attachment

A diagram is a PNG whose text chunk `mxfile` carries the drawing. That one file is the picture a reader sees and the document an author edits, so nothing has to be kept in step, and draw.io itself opens it.

|Question                     |Answer
|-----------------------------|-------------------------------------------------------
|Where is it kept?            |As an attachment of the object whose text shows it, uploaded by the author
|Who sees it?                 |Whoever sees the object: attachments are read through it
|Who may draw?                |Whoever may attach files to the object (`ObjectAttachPermission`)
|What does the text store?    |The path of the picture, an alternative text, the size and the alignment
|What happens on editing?     |The file gets its next version under a new id, and the text is pointed at it
|What does an old version show?|The diagram of its time, since every version of the file keeps its id

A draft therefore shows the new diagram while the published text still shows the former one. A diagram that is drawn but never published remains an attachment.

A text copied to another object shows the diagram of the first one, as every picture does. Edited there, it becomes a diagram of that object.

Files have two pixels for each of the drawing (`DiagramPicture.Scale`), which keeps them sharp; page and PDF show them in the size they were drawn in unless another is chosen. The background is white, in the dark theme too.

A diagram is placed like the other pictures of a text. The size is a slider whose left end is the size of the drawing and the rest a share of the line, from 20 to 100 % in steps of five - the widths the framework has a style for. The alignment is the setting of the framework's image carousel: left, centered, right, or at one side with the text flowing around. In the PDF no text flows around a diagram; it keeps its side.

## Drawing

The pen in the frame of the add-on, or a double click on the diagram, opens the diagram editor in a dialog, and the library does so for a new diagram. *Save* attaches the diagram, puts it into the text and closes the dialog; *Cancel* asks first when something was changed. The gear holds the alternative text, the alignment and the size.

A diagram needs an object it can be attached to. The editor names it through the address its pictures are uploaded to (`ImageUploadUri`), so an editor without one - the dialog creating an object - offers the add-on but asks to save the page first. The field of the settings says so, in the place of the diagram editor.

The editor of a comment takes no uploads. There the object is the one whose thread the comment is written to (`/api/1/comments/{key}`), not the one the page names: a preview beside a list is shown without the head of its page. Replies are plain text and hold no diagram. A comment for the service team only does not hide its diagram: as an attachment it reaches everyone who sees the object, which the dialog says beside its buttons.

|Part                                      |Task
|------------------------------------------|---------------------------------------------
|`editor/addons/diagram.js`                |Registers `ks-diagram`; draws the picture, and a note when it is gone
|`editor/plugins/diagram.js`               |The double click
|`kleenestar.diagram.field.js`             |Opens the dialog for an editor; the fields of the settings: preview and button, and the slider of the size
|`kleenestar.diagram.dialog.js`            |The dialog; speaks draw.io's embed protocol with the frame (JSON over `postMessage`)
|`DiagramAddonMetaFragment`                |Names the two addresses in `<meta>` elements
|`GET …/api/1/editor/frame?lang=&dark=`    |The page of the diagram editor with its own security policy
|`POST …/api/1/editor/picture?object=&replaces=`|Attaches a diagram; refuses a file that is no PNG with a drawing or exceeds 10 MB
|`DiagramPdfAddon`                         |The picture in the PDF

A personal access token may write diagrams with the scope of tickets.

## Offline and shut in

The installation may have no connection to the internet at all. Three things ensure it, each on its own:

1. **Nothing is missing.** The editor is assembled from draw.io's sources and embedded in the assembly. Its clients for online services are not part of it.
2. **It is told not to ask.** `start.js` switches every service of draw.io off (`offline`, `stealth`, `lockdown`, no export server).
3. **It cannot ask.** The page of the frame comes with its own content security policy: `default-src 'none'`, `connect-src 'none'`, scripts, styles and pictures from the installation only. Whatever a script would request elsewhere, the browser refuses.

The same policy puts the page in a sandbox without the origin of the installation. A diagram is a document somebody else may have prepared; opening it reaches neither the session nor the page around it, and the frame can store nothing in the browser. The page around it takes what the frame sends as data: the server checks the picture before it is kept.

A link in a diagram is part of the drawing only; the picture in the text is not clickable.

## The diagram editor

`tools/drawio/build.mjs` assembles `Assets/drawio` from a checkout of draw.io. The result is committed, so building the plugin needs neither Node.js nor a network.

```
git clone --depth 1 --branch v33.0.9 https://github.com/jgraph/drawio.git <checkout>
node tools/drawio/build.mjs <checkout>
```

The script names every file it takes, refuses another version of draw.io than it was written for, and refuses a license other than the plain Apache License 2.0. For a new version, compare its lists with `etc/build/build.xml` of draw.io, change `VERSION`, and run the tests.

**Included:** the editor and its graph library; the palettes *General*, *Misc*, *Advanced* and *UML* as draw.io defines them in its Apache-licensed sources; the palettes *Flowchart* and *Entity Relation*, drawn anew for KleeneStar from shapes built into the editor; freehand drawing, sketch style, pages, layers, tags; export as PNG, JPG, WebP, SVG, XML and JSON as a download; German and English.

**Left out:**

|Part                                                              |Reason
|------------------------------------------------------------------|----------------------------------------
|Shape and stencil libraries (cloud providers, network, BPMN, mockups, …), the icon search, `img/`|Under terms of their own that exclude a field of use
|Templates                                                         |CC BY 4.0, and most use the libraries above
|Mermaid, PlantUML, ELK layouts, org charts, Visio and Gliffy import, MathJax|Bundles whose licenses are not all stated clearly, or which need a service
|PDF export                                                        |Needs an export server; KleeneStar's own PDF prints the diagram
|Google Drive, OneDrive, GitHub, GitLab, Trello, collaboration     |Online services
|Automatic layouts but *Circle* and *Parallels*                    |Not part of draw.io's published sources

A diagram drawn elsewhere can be opened: *Settings → Edit Diagram* takes its XML. A shape of a library left out shows as a box with its label, and keeps its style for a draw.io that has the library.

Every part of the bundle is headed by its file name, `NOTICE.txt` lists the licenses, and the package carries them in `licenses/`. The start of `editor.js` says that it is a modified draw.io, as the Apache License asks.

## Limits

- The plugin does not serve the portal. A request shows a diagram in its text and in a comment as a picture, which the portal does itself (`kleenestar.portal.md`, *Texts*), to everybody who sees the request and the text it stands in. It can neither be drawn nor changed there.
- The import of Confluence turns draw.io macros into pictures, not into diagrams of this plugin.
- Without the plugin - removed or not active - a text keeps the add-on and its settings, and the core shows the picture in its place, on the page and in the PDF (`kleenestar.editoraddons.md`, *Without its plugin*). It cannot be edited then.
