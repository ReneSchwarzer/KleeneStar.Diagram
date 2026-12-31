/**
 * The parts KleeneStar adds to the diagram editor. They stand at the end of the bundle, so every
 * class of draw.io is there, and nothing of it runs yet.
 */

// draw.io's own configuration, which it reads from the page
window.ICONSEARCH_PATH = null;
window.ICON_SERVICE_PATH = null;

/**
 * The bundles with more shapes and layouts are not part of this editor; the start does not wait for them.
 * @param {string[]} scripts - The addresses.
 * @param {Function} onload - What runs afterwards.
 */
App.loadScripts = (scripts, onload) => onload();

// a diagram drawn elsewhere may name a shape of a library left out: it shows as a box with its label
mxStencilRegistry.dynamicLoading = false;
mxStencilRegistry.allowEval = false;

// the menus compare the class of the open file with these; nothing here is ever one of them
for (const name of ["DriveFile", "DriveLibrary", "GitHubFile", "GitHubLibrary", "GitLabFile", "GitLabLibrary", "OneDriveFile", "OneDriveLibrary", "TrelloFile",
    "TrelloLibrary"]) {
    window[name] = class { };
}

/**
 * The texts come with the bundle, everything else is refused without asking the network.
 */
{
    const getAll = mxUtils.getAll;

    mxUtils.getAll = function (urls, onload, onerror) {
        const texts = urls.map((url) => window.KLEENESTAR_DIAGRAM_BUNDLES[url.replace(/^.*(?=resources\/)/, "")]);

        if (texts.some((text) => text === undefined)) {
            return getAll.apply(this, arguments);
        }

        window.setTimeout(() => onload(texts.map((text) => ({ getText: () => text, getStatus: () => 200 }))), 0);
    };
}

/** The picture the palettes show for "an image goes here", drawn for KleeneStar. */
Sidebar.prototype.gearImage = "data:image/svg+xml," + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"64\" height=\"64\" viewBox=\"0 0 64 64\">"
    + "<rect x=\"4\" y=\"10\" width=\"56\" height=\"44\" rx=\"4\" fill=\"#dae8fc\" stroke=\"#6c8ebf\" stroke-width=\"3\"/>"
    + "<circle cx=\"20\" cy=\"25\" r=\"5\" fill=\"#6c8ebf\"/><path d=\"M10 48l14-14 9 9 9-12 12 17z\" fill=\"#6c8ebf\"/></svg>");

/** The palettes of this editor; each is drawn by shapes of the editor itself. */
Sidebar.prototype.configuration = [{ id: "general", libs: ["general", "misc", "advanced"] }, { id: "flowchart" }, { id: "uml" }, { id: "er" }, { id: "search" }];
Sidebar.prototype.defaultEntries = "general;flowchart;uml;er";
Sidebar.prototype.enabledLibraries = ["general", "flowchart", "uml", "er"];

Sidebar.prototype.updateEntries = function () {
    this.entries = [{
        title: mxResources.get("standard"),
        entries: [
            { title: mxResources.get("general"), id: "general" },
            { title: mxResources.get("flowchart"), id: "flowchart" },
            { title: mxResources.get("uml"), id: "uml" },
            { title: mxResources.get("entityRelation"), id: "er" }
        ]
    }];
};

/**
 * Leaves an entry out that is drawn by a shape of a library this editor does not have.
 */
for (const name of ["createVertexTemplateEntry", "createEdgeTemplateEntry"]) {
    const create = Sidebar.prototype[name];

    Sidebar.prototype[name] = function (style) {
        return /shape=mxgraph\./.test(style) ? () => null : create.apply(this, arguments);
    };
}

Sidebar.prototype.initPalettes = function () {
    this.addSearchPalette(true);
    this.addGeneralPalette(true);
    this.addMiscPalette(false);
    this.addAdvancedPalette(false);
    this.addFlowchartPalette(false);
    this.addUmlPalette(false);
    this.addErPalette(false);
    this.showEntries();
};

/**
 * Adds the palette of flowcharts, made of the shapes built into the editor.
 * @param {boolean} expand - Whether it is open.
 */
Sidebar.prototype.addFlowchartPalette = function (expand) {
    const box = "whiteSpace=wrap;html=1;";
    const tags = "flowchart flow chart ";

    this.setCurrentSearchEntryLibrary("flowchart");
    this.addPaletteFunctions("flowchart", mxResources.get("flowchart"), expand === true, [
        [`rounded=1;arcSize=50;${box}`, 120, 50, "Start / End", "terminator start end"],
        [`rounded=0;${box}`, 120, 60, "Process", "process step task"],
        [`rhombus;${box}`, 100, 80, "Decision", "decision condition question"],
        [`shape=parallelogram;perimeter=parallelogramPerimeter;fixedSize=1;${box}`, 120, 60, "Data", "data input output"],
        [`shape=process;backgroundOutline=1;${box}`, 120, 60, "Predefined Process", "predefined subprocess"],
        [`shape=hexagon;perimeter=hexagonPerimeter2;fixedSize=1;${box}`, 120, 60, "Preparation", "preparation"],
        [`shape=document;boundedLbl=1;${box}`, 120, 80, "Document", "document paper"],
        [`shape=manualInput;boundedLbl=1;${box}`, 120, 60, "Manual Input", "manual input keyboard"],
        [`shape=trapezoid;perimeter=trapezoidPerimeter;fixedSize=1;flipV=1;${box}`, 120, 60, "Manual Operation", "manual operation"],
        [`shape=internalStorage;backgroundOutline=1;${box}`, 80, 80, "Internal Storage", "internal storage memory"],
        [`shape=cylinder3;boundedLbl=1;backgroundOutline=1;size=12;${box}`, 80, 80, "Database", "database storage cylinder"],
        [`shape=dataStorage;fixedSize=1;${box}`, 120, 60, "Stored Data", "stored data"],
        [`shape=display;${box}`, 120, 60, "Display", "display screen"],
        [`shape=delay;${box}`, 100, 60, "Delay", "delay wait"],
        [`shape=loopLimit;${box}`, 120, 60, "Loop Limit", "loop limit"],
        [`shape=card;${box}`, 120, 60, "Card", "card punched"],
        [`shape=tape;${box}`, 120, 80, "Paper Tape", "tape"],
        [`shape=collate;${box}`, 60, 60, "Collate", "collate"],
        [`shape=sortShape;perimeter=rhombusPerimeter;${box}`, 60, 60, "Sort", "sort"],
        [`shape=orEllipse;perimeter=ellipsePerimeter;backgroundOutline=1;${box}`, 60, 60, "Or", "or logic"],
        [`shape=sumEllipse;perimeter=ellipsePerimeter;backgroundOutline=1;${box}`, 60, 60, "Summing Junction", "summing junction"],
        [`ellipse;aspect=fixed;${box}`, 40, 40, "On-page Reference", "connector reference"],
        [`shape=offPageConnector;${box}`, 60, 60, "Off-page Reference", "connector off page reference"],
        [`shape=note;backgroundOutline=1;${box}`, 100, 70, "Annotation", "annotation note comment"]
    ].map(([style, width, height, title, words]) => this.createVertexTemplateEntry(style, width, height, "", title, null, null, tags + words)).concat([
        this.createEdgeTemplateEntry("edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;endArrow=classic;", 50, 50, "", "Flow", null, tags + "arrow line connector"),
        this.createEdgeTemplateEntry("edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;endArrow=classic;dashed=1;", 50, 50, "", "Alternative Flow", null, tags + "arrow line connector dashed")
    ]));
    this.setCurrentSearchEntryLibrary();
};

/**
 * Adds the palette of entity relationship diagrams, made of the tables and arrows of the editor.
 * @param {boolean} expand - Whether it is open.
 */
Sidebar.prototype.addErPalette = function (expand) {
    const tags = "er entity relationship database ";
    const box = "whiteSpace=wrap;html=1;";
    const line = "edgeStyle=entityRelationEdgeStyle;fontSize=12;html=1;";

    /**
     * Returns the cell of a table with a key and further columns.
     * @param {string} name - The title.
     * @param {string[][]} rows - The mark and the name of each column.
     * @returns {mxCell} The cell.
     */
    const createTable = (name, rows) => {
        const table = new mxCell(name, new mxGeometry(0, 0, 180, 30 + 30 * rows.length), "shape=table;startSize=30;container=1;collapsible=1;childLayout=tableLayout;"
            + "fixedRows=1;rowLines=0;fontStyle=1;align=center;resizeLast=1;html=1;");

        table.vertex = true;

        rows.forEach(([mark, column], index) => {
            const row = new mxCell("", new mxGeometry(0, 30 + 30 * index, 180, 30), "shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;fillColor=none;collapsible=0;"
                + `dropTarget=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;top=0;left=0;right=0;bottom=${mark === "PK" ? 1 : 0};`);

            row.vertex = true;

            for (const [text, x, width, style] of [[mark, 0, 40, "fontStyle=1;"], [column, 40, 140, `align=left;spacingLeft=6;${mark === "PK" ? "fontStyle=5;" : ""}`]]) {
                const cell = new mxCell(text, new mxGeometry(x, 0, width, 30), `shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;${box}${style}`);

                cell.vertex = true;
                cell.geometry.alternateBounds = new mxRectangle(0, 0, width, 30);
                row.insert(cell);
            }

            table.insert(row);
        });

        return table;
    };

    /**
     * Returns the entry of a table.
     */
    const createTableEntry = (title, rows) => this.addEntry(tags + "table", () => this.createVertexTemplateFromCells([createTable("Table", rows)], 180, 30 + 30 * rows.length, title));

    this.setCurrentSearchEntryLibrary("er");
    this.addPaletteFunctions("er", mxResources.get("entityRelation"), expand === true, [
        createTableEntry("Table", [["PK", "id"], ["", "column"], ["", "column"]]),
        createTableEntry("Table with foreign key", [["PK", "id"], ["FK", "other_id"], ["", "column"], ["", "column"]]),
        this.createVertexTemplateEntry(`${box}align=center;`, 100, 40, "Entity", "Entity", null, null, tags + "entity"),
        this.createVertexTemplateEntry(`shape=ext;double=1;margin=3;${box}align=center;`, 100, 40, "Entity", "Weak Entity", null, null, tags + "weak entity"),
        this.createVertexTemplateEntry(`rhombus;${box}align=center;`, 120, 60, "Relationship", "Relationship", null, null, tags + "relationship"),
        this.createVertexTemplateEntry(`rhombus;double=1;${box}align=center;`, 120, 60, "Relationship", "Identifying Relationship", null, null, tags + "identifying relationship"),
        this.createVertexTemplateEntry(`ellipse;${box}align=center;`, 100, 40, "Attribute", "Attribute", null, null, tags + "attribute"),
        this.createVertexTemplateEntry(`ellipse;fontStyle=4;${box}align=center;`, 100, 40, "Attribute", "Key Attribute", null, null, tags + "key attribute"),
        this.createVertexTemplateEntry(`ellipse;dashed=1;${box}align=center;`, 100, 40, "Attribute", "Derived Attribute", null, null, tags + "derived attribute"),
        this.createVertexTemplateEntry(`ellipse;shape=doubleEllipse;margin=3;${box}align=center;`, 100, 40, "Attribute", "Multivalue Attribute", null, null, tags + "multivalue attribute")
    ].concat([
        ["ERmandOne", "ERmandOne", "One to One"],
        ["ERmandOne", "ERoneToMany", "One to Many"],
        ["ERmandOne", "ERzeroToMany", "One to Zero or Many"],
        ["ERmandOne", "ERzeroToOne", "One to Zero or One"],
        ["ERzeroToOne", "ERzeroToMany", "Zero or One to Zero or Many"],
        ["ERzeroToMany", "ERzeroToMany", "Many to Many"]
    ].map(([start, end, title]) => this.createEdgeTemplateEntry(`${line}startArrow=${start};endArrow=${end};`, 100, 100, "", title, null, `${tags}line arrow relation ${title.toLowerCase()}`))));
    this.setCurrentSearchEntryLibrary();
};

/**
 * Offers the layouts of the graph library itself; the others of draw.io's menu belong to bundles left out.
 */
{
    const init = Menus.prototype.init;

    Menus.prototype.init = function () {
        init.apply(this, arguments);

        const ui = this.editorUi;
        const graph = ui.editor.graph;

        this.get("layout").funct = (menu, parent) => {
            menu.addItem(mxResources.get("circle"), null, () => ui.executeLayout(() => {
                const cell = graph.getSelectionCell();

                new mxCircleLayout(graph).execute(cell && graph.model.getChildCount(cell) > 0 ? cell : graph.getDefaultParent());
            }, true), parent, null, graph.isEnabled());

            menu.addItem(mxResources.get("parallels"), null, () => ui.executeLayout(() => {
                const layout = new mxParallelEdgeLayout(graph);

                layout.checkOverlap = true;
                layout.execute(graph.getDefaultParent(), graph.isSelectionEmpty() ? null : graph.getSelectionCells());
            }, true), parent, null, graph.isEnabled());
        };
    };
}
