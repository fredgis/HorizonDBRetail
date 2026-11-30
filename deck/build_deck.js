// Builds HorizonDB_Comparisons_Nov2026.pptx next to this file.
//   npm install    (once, installs pptxgenjs)
//   node build_deck.js [output.pptx]
const path = require("path");
const pptxgen = require("pptxgenjs");

const OUT = process.argv[2] || path.join(__dirname, "HorizonDB_Comparisons_Nov2026.pptx");

// Navy carries text and compute, slate is secondary text, amber marks the write path in every diagram.
const C = {
  navy: "1F2A44", slate: "5B6B82", amber: "E3A33B", gray: "E6EAF0", lake: "C9D6E8",
  zebra: "F4F6F9", border: "D5DBE5", ink: "2B3445", white: "FFFFFF", softText: "C9D1DE",
};
const HF = "Segoe UI Semibold";
const BF = "Segoe UI";
const FOOTER = "PostgreSQL and SQL options in Fabric and Azure, November 2026";

function contentSlide(pres, { section, title, source }) {
  const s = pres.addSlide();
  s.background = { color: C.white };
  s.addText(section, { x: 0.6, y: 0.35, w: 10, h: 0.3, fontFace: BF, fontSize: 12, color: C.slate, margin: 0 });
  s.addText(title, { x: 0.6, y: 0.66, w: 12.13, h: 0.65, fontFace: HF, fontSize: 26, color: C.navy, margin: 0, valign: "middle" });
  if (source) s.addText(source, { x: 0.6, y: 6.78, w: 11.3, h: 0.26, fontFace: BF, fontSize: 9, italic: true, color: C.slate, margin: 0 });
  s.addText(FOOTER, { x: 0.6, y: 7.1, w: 8, h: 0.24, fontFace: BF, fontSize: 9, color: C.slate, margin: 0 });
  s.slideNumber = { x: 12.13, y: 7.06, w: 0.6, h: 0.28, fontFace: BF, fontSize: 9, color: C.slate, align: "right" };
  return s;
}

function divider(pres, num, title, desc) {
  const s = pres.addSlide();
  s.background = { color: C.navy };
  s.addText(num, { x: 0.8, y: 1.9, w: 3, h: 1.2, fontFace: HF, fontSize: 72, color: C.amber, margin: 0 });
  s.addText(title, { x: 0.8, y: 3.2, w: 11.5, h: 0.9, fontFace: HF, fontSize: 38, color: C.white, margin: 0 });
  s.addText(desc, { x: 0.8, y: 4.2, w: 10.5, h: 0.9, fontFace: BF, fontSize: 17, color: C.softText, margin: 0, valign: "top" });
  s.slideNumber = { x: 12.13, y: 7.06, w: 0.6, h: 0.28, fontFace: BF, fontSize: 9, color: C.softText, align: "right" };
  return s;
}

function runs(items, { color = C.ink, fontSize = 13, space = 6 } = {}) {
  return items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, color, fontSize, paraSpaceAfter: space } }));
}

function table(s, header, rows, { y = 1.55, colW, fontSize = 12 } = {}) {
  const data = [header.map((h) => ({ text: h, options: { fontFace: HF, color: C.white, fill: { color: C.navy }, fontSize: fontSize + 0.5, valign: "middle" } }))];
  rows.forEach((r, ri) => data.push(r.map((cell, ci) => ({
    text: cell,
    options: { fontFace: ci === 0 ? HF : BF, color: ci === 0 ? C.navy : C.ink, fill: { color: ri % 2 ? C.zebra : C.white }, fontSize, valign: "middle" },
  }))));
  s.addTable(data, { x: 0.6, y, w: colW.reduce((a, b) => a + b, 0), colW, border: { type: "solid", pt: 0.75, color: C.border }, margin: [4, 7, 4, 7] });
}

const NODE = {
  client: { fill: C.white, line: C.navy, color: C.navy },
  endpoint: { fill: C.white, line: C.slate, color: C.navy },
  compute: { fill: C.navy, line: C.navy, color: C.white },
  writer: { fill: C.amber, line: C.amber, color: C.navy },
  storage: { fill: C.gray, line: C.gray, color: C.navy },
  lake: { fill: C.lake, line: C.lake, color: C.navy },
  dashed: { fill: C.white, line: C.slate, color: C.navy, dash: "dash" },
};

function node(pres, s, x, y, w, h, kind, title, sub, size = 13) {
  const st = NODE[kind];
  const textRuns = [{ text: title, options: { bold: true, fontSize: size, breakLine: !!sub } }];
  if (sub) textRuns.push({ text: sub, options: { fontSize: size - 2.5 } });
  s.addText(textRuns, {
    x, y, w, h, shape: pres.shapes.RECTANGLE,
    fill: { color: st.fill }, line: { color: st.line, width: 1, dashType: st.dash || "solid" },
    fontFace: BF, color: st.color, align: "center", valign: "middle", margin: 3,
  });
}

function arrow(pres, s, x1, y1, x2, y2) {
  s.addShape(pres.shapes.LINE, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1,
    line: { color: C.slate, width: 1.25, endArrowType: "triangle" },
  });
}

function legend(pres, s) {
  const items = [[C.amber, "write path"], [C.navy, "compute"], [C.gray, "storage"], [C.lake, "Fabric analytics"]];
  items.forEach(([col, label], i) => {
    const x = 0.6 + i * 1.75;
    s.addShape(pres.shapes.RECTANGLE, { x, y: 6.44, w: 0.16, h: 0.16, fill: { color: col }, line: { color: col === C.gray || col === C.lake ? C.border : col, width: 0.75 } });
    s.addText(label, { x: x + 0.24, y: 6.38, w: 1.45, h: 0.28, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle" });
  });
}

function factsPanel(pres, s, title, items, fontSize = 12) {
  s.addShape(pres.shapes.RECTANGLE, { x: 8.35, y: 1.55, w: 4.38, h: 4.75, fill: { color: C.navy }, line: { color: C.navy } });
  s.addText(title, { x: 8.6, y: 1.72, w: 3.9, h: 0.4, fontFace: HF, fontSize: 15, color: C.amber, margin: 0 });
  s.addText(runs(items, { color: C.white, fontSize, space: 7 }), { x: 8.6, y: 2.2, w: 3.95, h: 3.95, fontFace: BF, margin: 0, valign: "top" });
}

function columnList(s, x, y, w, head, items, { fontSize = 12.5, headColor = C.navy } = {}) {
  s.addText(head, { x, y, w, h: 0.4, fontFace: HF, fontSize: 15, color: headColor, margin: 0 });
  s.addText(runs(items, { fontSize, space: 6 }), { x, y: y + 0.48, w, h: 4.4, fontFace: BF, margin: 0, valign: "top" });
}

const CODE_COMMENT = "A3B1C6";

// Same template for every extension: text on the left, navy code panel on the right, linked source.
function extSlide(pres, { title, does, scenario, notes, code, result, source, url }) {
  const s = contentSlide(pres, { section: "05 Extension library", title, source: null });
  const LX = 0.6, LW = 5.95;
  s.addText("What it does", { x: LX, y: 1.55, w: LW, h: 0.34, fontFace: HF, fontSize: 14, color: C.navy, margin: 0 });
  s.addText(runs(does, { fontSize: 12, space: 4 }), { x: LX, y: 1.93, w: LW, h: 1.55, fontFace: BF, margin: 0, valign: "top" });
  s.addShape(pres.shapes.RECTANGLE, { x: LX, y: 3.62, w: LW, h: 1.3, fill: { color: C.zebra }, line: { color: C.border, width: 0.75 } });
  s.addText("Scenario on HorizonRetail", { x: LX + 0.2, y: 3.72, w: LW - 0.4, h: 0.32, fontFace: HF, fontSize: 13, color: C.navy, margin: 0 });
  s.addText(scenario, { x: LX + 0.2, y: 4.06, w: LW - 0.4, h: 0.78, fontFace: BF, fontSize: 12, color: C.ink, margin: 0, valign: "top" });
  s.addText("Good to know", { x: LX, y: 5.06, w: LW, h: 0.34, fontFace: HF, fontSize: 14, color: C.navy, margin: 0 });
  s.addText(runs(notes, { fontSize: 12, space: 4 }), { x: LX, y: 5.44, w: LW, h: 1.24, fontFace: BF, margin: 0, valign: "top" });

  const PX = 6.95, PW = 5.78, PY = 1.55, PH = 5.13;
  s.addShape(pres.shapes.RECTANGLE, { x: PX, y: PY, w: PW, h: PH, fill: { color: C.navy }, line: { color: C.navy } });
  s.addText("Example", { x: PX + 0.25, y: PY + 0.16, w: 3, h: 0.32, fontFace: HF, fontSize: 14, color: C.amber, margin: 0 });
  const lines = code.map((line, i) => ({
    text: line || " ",
    options: { color: line.trim().startsWith("--") ? CODE_COMMENT : C.white, breakLine: i < code.length - 1 },
  }));
  s.addText(lines, { x: PX + 0.25, y: PY + 0.6, w: PW - 0.4, h: PH - (result ? 1.3 : 0.75), fontFace: "Consolas", fontSize: 11, margin: 0, valign: "top" });
  if (result) {
    s.addShape(pres.shapes.LINE, { x: PX + 0.25, y: PY + PH - 0.62, w: PW - 0.5, h: 0, line: { color: C.slate, width: 0.75 } });
    s.addText(result, { x: PX + 0.25, y: PY + PH - 0.55, w: PW - 0.5, h: 0.42, fontFace: BF, fontSize: 11.5, color: C.amber, margin: 0, valign: "middle" });
  }
  s.addText([{ text: source, options: { hyperlink: { url, tooltip: url } } }], { x: 0.6, y: 6.78, w: 11.3, h: 0.26, fontFace: BF, fontSize: 9, italic: true, color: C.slate, margin: 0 });
  return s;
}

// Cells are [text, kind]: Y available, P partial/preview/other mechanism, N no, U not documented.
function matrix(pres, s, header, rows, note) {
  const colW = [2.83, 1.55, 1.55, 1.55, 1.55, 1.55, 1.55];
  const ST = {
    Y: { fill: "DCE5F1", color: C.navy, label: "Available" },
    P: { fill: "FAEBD0", color: C.navy, label: "Partial, preview or another mechanism" },
    N: { fill: C.white, color: C.slate, label: "No" },
    U: { fill: C.white, color: "8C99AD", italic: true, label: "Not documented" },
  };
  const data = [header.map((h, i) => ({ text: h, options: { fontFace: HF, fontSize: 11, color: C.white, fill: { color: C.navy }, align: i ? "center" : "left", valign: "middle" } }))];
  rows.forEach((r) => data.push(r.map((cell, i) => {
    if (!i) return { text: cell, options: { fontFace: HF, fontSize: 10.5, color: C.navy, fill: { color: C.white }, valign: "middle" } };
    const [text, k] = cell;
    const st = ST[k];
    return { text, options: { fontFace: BF, fontSize: 10.5, color: st.color, italic: !!st.italic, fill: { color: st.fill }, align: "center", valign: "middle" } };
  })));
  s.addTable(data, { x: 0.6, y: 1.5, w: 12.13, colW, rowH: [0.48, ...rows.map(() => 0.43)], border: { type: "solid", pt: 0.75, color: C.border }, margin: [3, 5, 3, 5] });
  [["Y", 0.6, 1.1], ["P", 1.95, 2.9], ["N", 5.05, 0.6], ["U", 5.95, 1.5]].forEach(([k, x, w]) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y: 6.04, w: 0.16, h: 0.16, fill: { color: ST[k].fill }, line: { color: C.border, width: 0.75 } });
    s.addText(ST[k].label, { x: x + 0.24, y: 5.98, w, h: 0.28, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle" });
  });
  s.addText(note, { x: 0.6, y: 6.32, w: 12.13, h: 0.42, fontFace: BF, fontSize: 10, italic: true, color: C.slate, margin: 0, valign: "top" });
}

// Groups of links stacked in one column: [{ head, items: [[label, url or null], ...] }, ...]
function linkGroups(s, x, y, w, groups) {
  const body = [];
  groups.forEach((g, gi) => {
    body.push({ text: g.head, options: { fontFace: HF, fontSize: 13, color: C.navy, breakLine: true, paraSpaceBefore: gi ? 12 : 0, paraSpaceAfter: 4 } });
    g.items.forEach(([label, url], j) => {
      const last = gi === groups.length - 1 && j === g.items.length - 1;
      const o = { fontFace: BF, fontSize: 11, color: C.ink, breakLine: !last, paraSpaceAfter: 3 };
      if (url) o.hyperlink = { url, tooltip: url };
      body.push({ text: label, options: o });
    });
  });
  s.addText(body, { x, y, w, h: 5.1, margin: 0, valign: "top" });
}

function codePanel(pres, s, { x, y, w, h, title, lines, fontSize = 10.5 }) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.navy }, line: { color: C.navy } });
  s.addText(title, { x: x + 0.25, y: y + 0.14, w: w - 0.5, h: 0.32, fontFace: HF, fontSize: 13, color: C.amber, margin: 0 });
  const body = lines.map((line, i) => ({
    text: line || " ",
    options: { color: /^\s*(--|#)/.test(line) ? CODE_COMMENT : C.white, breakLine: i < lines.length - 1 },
  }));
  s.addText(body, { x: x + 0.25, y: y + 0.55, w: w - 0.4, h: h - 0.7, fontFace: "Consolas", fontSize, margin: 0, valign: "top" });
}

// Table symbol in the PowerAMC style: name and row count, then column, type, key markers, then indexes.
const MPD = { head: 0.32, row: 0.23 };
function mpdTable(pres, s, { x, y, w = 3.6, name, count, cols, index }) {
  const n = cols.length + (index ? 1 : 0);
  const h = MPD.head + n * MPD.row + 0.06;
  const rowY = (i) => y + MPD.head + 0.03 + i * MPD.row;
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.white }, line: { color: C.navy, width: 1 } });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: MPD.head, fill: { color: C.navy }, line: { color: C.navy, width: 1 } });
  s.addText(name, { x: x + 0.12, y, w: w - 1.3, h: MPD.head, fontFace: HF, fontSize: 12, color: C.white, margin: 0, valign: "middle" });
  s.addText(count, { x: x + w - 1.2, y, w: 1.08, h: MPD.head, fontFace: BF, fontSize: 10, color: C.softText, margin: 0, valign: "middle", align: "right" });
  cols.forEach(([col, type, key], i) => {
    const pk = !!key && key.includes("pk");
    s.addText(col, { x: x + 0.12, y: rowY(i), w: 1.45, h: MPD.row, fontFace: BF, fontSize: 10, color: C.ink, underline: pk ? { style: "sng" } : undefined, margin: 0, valign: "middle" });
    s.addText(type, { x: x + 1.6, y: rowY(i), w: 1.25, h: MPD.row, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle" });
    if (key) s.addText(key, { x: x + w - 0.8, y: rowY(i), w: 0.68, h: MPD.row, fontFace: BF, fontSize: 10, color: C.navy, margin: 0, valign: "middle", align: "right" });
  });
  if (index) {
    const iy = rowY(cols.length);
    s.addShape(pres.shapes.LINE, { x: x + 0.12, y: iy + 0.01, w: w - 0.24, h: 0, line: { color: C.border, width: 0.75 } });
    s.addText(index, { x: x + 0.12, y: iy, w: w - 0.24, h: MPD.row, fontFace: BF, fontSize: 9.5, italic: true, color: C.slate, margin: 0, valign: "middle" });
  }
  return { x, y, w, h, rowMid: (i) => rowY(i) + MPD.row / 2 };
}

function mpdView(pres, s, { x, y, w, name, cols, note }) {
  const h = MPD.head + cols.length * MPD.row + 0.06;
  const dashed = { color: C.slate, width: 1, dashType: "dash" };
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.white }, line: dashed });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: MPD.head, fill: { color: C.gray }, line: dashed });
  s.addText(name, { x: x + 0.12, y, w: w - 0.9, h: MPD.head, fontFace: HF, fontSize: 12, color: C.navy, margin: 0, valign: "middle" });
  s.addText("view", { x: x + w - 0.8, y, w: 0.68, h: MPD.head, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle", align: "right" });
  cols.forEach(([col, type], i) => {
    const ry = y + MPD.head + 0.03 + i * MPD.row;
    s.addText(col, { x: x + 0.12, y: ry, w: 1.65, h: MPD.row, fontFace: BF, fontSize: 10, color: C.ink, margin: 0, valign: "middle" });
    s.addText(type, { x: x + 1.85, y: ry, w: w - 1.97, h: MPD.row, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle" });
  });
  s.addText(note, { x, y: y + h + 0.05, w, h: 0.36, fontFace: BF, fontSize: 9.5, italic: true, color: C.slate, margin: 0, valign: "top" });
}

function linkSlide(pres, section, title, cols) {
  const s = contentSlide(pres, { section, title, source: "Preview features, limits and regions change. Check these pages again before a production decision." });
  cols.forEach((col, i) => {
    const x = 0.6 + i * 6.23, w = 5.9;
    s.addText(col.head, { x, y: 1.55, w, h: 0.36, fontFace: HF, fontSize: 15, color: C.navy, margin: 0 });
    const body = col.items
      ? col.items.map(([label, url], j) => ({ text: label, options: { hyperlink: { url, tooltip: url }, breakLine: j < col.items.length - 1, paraSpaceAfter: 5 } }))
      : runs(col.text, { fontSize: 12.5, space: 8 });
    s.addText(body, { x, y: 2.0, w, h: 4.65, fontFace: BF, fontSize: 12.5, color: C.ink, margin: 0, valign: "top" });
  });
  return s;
}

function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.author = "HorizonDBRetail";
  pres.title = "PostgreSQL and SQL options in Fabric and Azure";

  // Title
  {
    const s = pres.addSlide();
    s.background = { color: C.navy };
    s.addText("Microsoft Fabric and Azure databases", { x: 0.8, y: 1.3, w: 10, h: 0.45, fontFace: BF, fontSize: 18, color: C.amber, margin: 0 });
    s.addText("PostgreSQL and SQL options in Fabric and Azure", { x: 0.8, y: 1.85, w: 11.2, h: 1.6, fontFace: HF, fontSize: 42, color: C.white, margin: 0, valign: "top" });
    s.addText("HorizonDB, Fabric SQL database, Flexible Server, Elastic clusters and DocumentDB: how they are built, how they compare, how they scale, and which extensions they offer.", { x: 0.8, y: 3.6, w: 10.2, h: 1.0, fontFace: BF, fontSize: 18, color: C.softText, margin: 0, valign: "top" });
    s.addText("November 2026. Hands-on checks in a Contoso demo tenant and workspace.", { x: 0.8, y: 6.3, w: 10, h: 0.4, fontFace: BF, fontSize: 13, color: C.softText, margin: 0 });
  }

  // Agenda
  {
    const s = contentSlide(pres, { section: "Contents", title: "What this deck covers" });
    const items = [
      ["", "Which service for which workload", "One table to start with"],
      ["01", "Architecture", "One slide per service, same layout"],
      ["02", "Comparisons", "Inside Fabric, Azure against Fabric, HorizonDB against Flexible Server"],
      ["03", "Scaling and sharding", "How each service grows, and which ones spread writes across machines"],
      ["04", "Fabric HorizonDB in practice", "What we built, the data model and the load scripts"],
      ["05", "Extension library", "One slide per installed extension, with a scenario and an example"],
      ["06", "Extensions by engine", "Which capability exists on which service"],
    ];
    items.forEach(([num, head, desc], i) => {
      const y = 1.6 + i * 0.68;
      s.addText(num, { x: 0.6, y, w: 0.9, h: 0.55, fontFace: HF, fontSize: 24, color: C.amber, margin: 0, valign: "middle" });
      s.addText(head, { x: 1.6, y, w: 4.6, h: 0.55, fontFace: HF, fontSize: 18, color: C.navy, margin: 0, valign: "middle" });
      s.addText(desc, { x: 6.3, y, w: 6.4, h: 0.55, fontFace: BF, fontSize: 13.5, color: C.slate, margin: 0, valign: "middle" });
    });
  }

  // Which service for which workload
  {
    const s = contentSlide(pres, { section: "Start here", title: "Which service for which workload", source: "Synthesis of the sections that follow. Preview behavior can change before general availability." });
    table(s, ["Workload", "Service", "Why"], [
      ["Production database inside Fabric", "Fabric SQL database", "Generally available, multi-user security, backups, Git and pipelines"],
      ["PostgreSQL experiments inside Fabric", "Fabric HorizonDB (preview)", "Serverless, mirrored to OneLake; only the creator can connect for now"],
      ["Large, write-heavy PostgreSQL in one Azure region", "Azure HorizonDB", "Up to 192 vCores on the writer, 128 TB, reader nodes without data copies"],
      ["Most PostgreSQL workloads, several regions, small budgets", "PostgreSQL Flexible Server", "Every community version, cross-region replicas, Burstable tier"],
      ["Relational data that outgrows one machine", "PostgreSQL Elastic clusters", "Citus spreads tables and writes across nodes"],
      ["Applications written for MongoDB", "Azure DocumentDB", "MongoDB protocol on PostgreSQL, sharding without downtime"],
      ["JSON documents natively in Fabric", "Cosmos DB in Fabric", "NoSQL API, mirrored to OneLake"],
    ], { colW: [4.1, 3.3, 4.73], fontSize: 13 });
  }

  // 01 Architecture
  divider(pres, "01", "Architecture", "One slide per service, same layout. Amber marks where writes land.");

  // Fabric SQL database
  {
    const s = contentSlide(pres, { section: "01 Architecture", title: "Fabric SQL database: serverless Azure SQL, mirrored to OneLake", source: "Microsoft Learn: Fabric SQL database limitations, billing, backup, encryption, authentication, source control." });
    node(pres, s, 0.6, 1.6, 3.5, 0.55, "client", "Apps, SSMS, VS Code, drivers");
    arrow(pres, s, 2.35, 2.15, 2.35, 2.4);
    node(pres, s, 0.6, 2.4, 3.5, 0.5, "endpoint", "TDS endpoint, port 1433, Entra ID", null, 12);
    arrow(pres, s, 2.35, 2.9, 2.35, 3.15);
    node(pres, s, 0.6, 3.15, 3.5, 1.0, "writer", "SQL database engine", "serverless, up to 32 vCores, pauses after 15 min idle");
    arrow(pres, s, 2.35, 4.15, 2.35, 4.4);
    node(pres, s, 0.6, 4.4, 3.5, 0.95, "storage", "Database storage", "up to 4 TB, automatic backups, restore 7 to 35 days");
    arrow(pres, s, 4.1, 3.65, 4.5, 3.65);
    node(pres, s, 4.5, 3.15, 3.5, 1.0, "lake", "OneLake", "tables mirrored to Delta automatically");
    arrow(pres, s, 6.25, 4.15, 6.25, 4.4);
    node(pres, s, 4.5, 4.4, 3.5, 0.95, "lake", "SQL analytics endpoint", "read-only T-SQL over the mirror");
    arrow(pres, s, 6.25, 5.35, 6.25, 5.6);
    node(pres, s, 4.5, 5.6, 3.5, 0.55, "client", "Power BI, Spark, notebooks", null, 12);
    legend(pres, s);
    factsPanel(pres, s, "What matters", [
      "Generally available. Same engine as Azure SQL Database, T-SQL.",
      "Entra users, groups and service principals, with T-SQL permissions, row and object security.",
      "Autoscale up to 32 vCores, with a cap you can set.",
      "Up to 4 TB. Point-in-time restore 7 days by default, 35 at most.",
      "Git integration, deployment pipelines, GraphQL API.",
      "Your own keys at workspace level, Private Link.",
    ]);
  }

  // Fabric HorizonDB
  {
    const s = contentSlide(pres, { section: "01 Architecture", title: "Fabric HorizonDB: serverless PostgreSQL with OneLake built in", source: "Live checks on HorizonRetail, 29 Nov 2026. Microsoft Learn: Fabric HorizonDB overview, connect, authentication, extensions." });
    node(pres, s, 0.6, 1.6, 3.5, 0.55, "client", "Apps, psql, VS Code PostgreSQL");
    arrow(pres, s, 2.35, 2.15, 2.35, 2.4);
    node(pres, s, 0.6, 2.4, 3.5, 0.5, "endpoint", "PostgreSQL endpoint, port 5432, Entra token", null, 12);
    arrow(pres, s, 2.35, 2.9, 2.35, 3.15);
    node(pres, s, 0.6, 3.15, 3.5, 1.0, "writer", "HorizonDB engine", "PostgreSQL 17.11, pauses when idle, resumes on connect");
    arrow(pres, s, 2.35, 4.15, 2.35, 4.4);
    node(pres, s, 0.6, 4.4, 3.5, 0.95, "storage", "Service-managed storage", "separate from compute, no published cap");
    arrow(pres, s, 2.35, 5.6, 2.35, 5.35);
    node(pres, s, 0.6, 5.6, 3.5, 0.55, "dashed", "Copy job loads Fabric results back", null, 11.5);
    node(pres, s, 4.5, 1.6, 3.5, 0.8, "lake", "Fabric Data Warehouse", "queried from PostgreSQL with pg_fabric_fdw", 12.5);
    arrow(pres, s, 4.1, 3.35, 4.5, 2.25);
    arrow(pres, s, 4.1, 3.75, 4.5, 3.75);
    node(pres, s, 4.5, 3.15, 3.5, 1.0, "lake", "OneLake", "tables mirrored to Delta (azure_cdc)");
    arrow(pres, s, 6.25, 4.15, 6.25, 4.4);
    node(pres, s, 4.5, 4.4, 3.5, 0.95, "lake", "SQL analytics endpoint", "read-only, created automatically");
    legend(pres, s);
    factsPanel(pres, s, "Checked live on HorizonRetail", [
      "version() returns PostgreSQL 17.11 (HorizonDB).",
      "No Citus: not installed, not even packaged.",
      "pg_is_in_recovery() is false. This is the single writer.",
      "wal_level is logical, which feeds the OneLake mirror.",
      "Token scope that works: ossrdbms-aad.database.windows.net.",
      "Only the creator's Entra identity can connect.",
    ]);
  }

  // Azure HorizonDB
  {
    const s = contentSlide(pres, { section: "01 Architecture", title: "Azure HorizonDB: one writer, up to 15 readers, one shared storage layer", source: "Microsoft Learn: Azure HorizonDB overview, compute nodes, connection endpoints, high availability, limits." });
    s.addText("Applications", { x: 0.6, y: 1.55, w: 7.4, h: 0.28, fontFace: BF, fontSize: 11, bold: true, color: C.slate, align: "center", margin: 0 });
    s.addText("Read/write endpoint, follows failover", { x: 0.8, y: 1.88, w: 3.3, h: 0.42, shape: pres.shapes.RECTANGLE, fill: { color: C.white }, line: { color: C.slate, width: 1 }, fontFace: BF, fontSize: 11.5, color: C.navy, align: "center", valign: "middle", margin: 0 });
    s.addText("Read-only endpoint, balanced", { x: 4.5, y: 1.88, w: 3.3, h: 0.42, shape: pres.shapes.RECTANGLE, fill: { color: C.white }, line: { color: C.slate, width: 1 }, fontFace: BF, fontSize: 11.5, color: C.navy, align: "center", valign: "middle", margin: 0 });
    arrow(pres, s, 2.45, 2.3, 2.45, 2.6);
    arrow(pres, s, 6.15, 2.3, 6.15, 2.6);
    node(pres, s, 0.8, 2.6, 3.3, 0.85, "writer", "Writer node", "read-write, exactly one per cluster", 14);
    s.addShape(pres.shapes.RECTANGLE, { x: 4.7, y: 2.48, w: 3.3, h: 0.85, fill: { color: C.border }, line: { color: C.border } });
    s.addShape(pres.shapes.RECTANGLE, { x: 4.6, y: 2.54, w: 3.3, h: 0.85, fill: { color: "8E9AB3" }, line: { color: "8E9AB3" } });
    node(pres, s, 4.5, 2.6, 3.3, 0.85, "compute", "Reader nodes", "up to 15, read-only, same region", 14);
    arrow(pres, s, 2.45, 3.45, 2.45, 3.7);
    arrow(pres, s, 6.15, 3.45, 6.15, 3.7);
    s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 3.7, w: 7.4, h: 1.75, fill: { color: C.white }, line: { color: C.navy, width: 1.25 } });
    s.addText("Shared storage: one copy for every node, spread over zones, grows to 128 TB", { x: 0.8, y: 3.76, w: 7.0, h: 0.36, fontFace: BF, fontSize: 12, bold: true, color: C.navy, margin: 0, valign: "middle" });
    node(pres, s, 0.8, 4.18, 3.4, 1.0, "storage", "Log (WAL) storage", "durable commit log, commit under 1 ms");
    node(pres, s, 4.4, 4.18, 3.4, 1.0, "storage", "Data page storage", "pages split over many storage servers");
    arrow(pres, s, 4.3, 5.45, 4.3, 5.7);
    s.addText("Azure Blob storage: log archive, data pages, backups", { x: 0.6, y: 5.7, w: 7.4, h: 0.5, shape: pres.shapes.RECTANGLE, fill: { color: C.gray }, line: { color: C.gray }, fontFace: BF, fontSize: 12, color: C.navy, align: "center", valign: "middle", margin: 0 });
    legend(pres, s);
    factsPanel(pres, s, "What matters", [
      "The writer scales up from 2 to 192 vCores (Intel) or 96 (AMD).",
      "Each vCore brings 8 GB of RAM and 32 GB of local SSD cache.",
      "Readers share the storage, so adding one copies no data.",
      "High availability: ZoneRedundant or AnyZone. Microsoft announces failover under 5 seconds.",
      "PostgreSQL 17, 18 in preview. 13 regions.",
      "No readers in another region yet.",
    ]);
  }

  // Flexible Server
  {
    const s = contentSlide(pres, { section: "01 Architecture", title: "Flexible Server: classic PostgreSQL, every copy has its own disk", source: "Microsoft Learn: Azure Database for PostgreSQL compute, storage, read replicas, high availability." });
    node(pres, s, 0.6, 1.6, 7.4, 0.5, "client", "Applications");
    arrow(pres, s, 4.3, 2.1, 4.3, 2.35);
    node(pres, s, 2.7, 2.35, 3.2, 0.5, "endpoint", "Port 5432, built-in PgBouncer on 6432", null, 11.5);
    arrow(pres, s, 4.3, 2.85, 4.3, 3.1);
    node(pres, s, 2.7, 3.1, 3.2, 0.95, "writer", "Primary server", "community PostgreSQL on a VM");
    arrow(pres, s, 5.9, 3.575, 6.15, 3.575);
    node(pres, s, 6.15, 3.1, 1.85, 0.95, "compute", "HA standby", "other zone, synchronous", 12.5);
    arrow(pres, s, 2.7, 3.575, 2.45, 3.575);
    node(pres, s, 0.6, 3.1, 1.85, 0.95, "compute", "Read replicas", "up to 5, any region", 12.5);
    node(pres, s, 0.6, 4.3, 1.85, 0.7, "storage", "Own disks", null, 12);
    node(pres, s, 2.7, 4.3, 3.2, 0.7, "storage", "Managed disk", "size and IOPS you pick, up to 64 TiB", 12.5);
    node(pres, s, 6.15, 4.3, 1.85, 0.7, "storage", "Own disk", null, 12);
    arrow(pres, s, 1.525, 4.05, 1.525, 4.3);
    arrow(pres, s, 4.3, 4.05, 4.3, 4.3);
    arrow(pres, s, 7.075, 4.05, 7.075, 4.3);
    node(pres, s, 0.6, 5.3, 7.4, 0.6, "storage", "Backups in Azure Storage, geo-redundant if you choose it", null, 12);
    legend(pres, s);
    factsPanel(pres, s, "What matters", [
      "Community PostgreSQL, every supported version.",
      "Burstable 1 to 20 vCores. General Purpose and Memory Optimized 2 to 192.",
      "Up to 5 read replicas (30 with cascading), in other regions, promotable to writer.",
      "Built-in PgBouncer, VNet integration, maintenance window of your choice.",
      "In-place major version upgrade.",
      "More than 60 regions.",
    ]);
  }

  // Elastic clusters
  {
    const s = contentSlide(pres, { section: "01 Architecture", title: "Elastic clusters: Citus spreads tables across nodes", source: "Microsoft Learn: Azure Database for PostgreSQL elastic clusters concepts. Cosmos DB for PostgreSQL retirement notice." });
    node(pres, s, 0.6, 1.6, 7.4, 0.45, "client", "Applications");
    arrow(pres, s, 1.75, 2.05, 1.75, 2.3);
    arrow(pres, s, 5.575, 2.05, 5.575, 2.3);
    node(pres, s, 0.6, 2.3, 2.3, 0.6, "endpoint", "Port 5432", "coordinator: DDL, cluster operations", 12);
    node(pres, s, 3.15, 2.3, 4.85, 0.6, "endpoint", "Port 7432", "connections balanced over the nodes", 12);
    arrow(pres, s, 1.75, 2.9, 1.75, 3.2);
    arrow(pres, s, 4.3, 2.9, 4.3, 3.2);
    arrow(pres, s, 6.85, 2.9, 6.85, 3.2);
    node(pres, s, 0.6, 3.2, 2.3, 0.95, "compute", "Node 0", "coordinator role: metadata, DDL", 13);
    node(pres, s, 3.15, 3.2, 2.3, 0.95, "writer", "Node 1", "its own shards, takes writes", 13);
    node(pres, s, 5.7, 3.2, 2.3, 0.95, "writer", "Node 2", "its own shards, takes writes", 13);
    arrow(pres, s, 1.75, 4.15, 1.75, 4.4);
    arrow(pres, s, 4.3, 4.15, 4.3, 4.4);
    arrow(pres, s, 6.85, 4.15, 6.85, 4.4);
    node(pres, s, 0.6, 4.4, 2.3, 0.55, "storage", "Own storage", null, 12);
    node(pres, s, 3.15, 4.4, 2.3, 0.55, "storage", "Own storage", null, 12);
    node(pres, s, 5.7, 4.4, 2.3, 0.55, "storage", "Own storage", null, 12);
    node(pres, s, 0.6, 5.25, 7.4, 0.8, "dashed", "Scale out: add a node, then rebalance shards", "reference tables are copied to every node", 12.5);
    legend(pres, s);
    factsPanel(pres, s, "What matters", [
      "Managed Citus inside Azure Database for PostgreSQL.",
      "Shared nothing: each node has its own compute and storage, all on the same tier.",
      "Shard by row (distribution column) or by schema.",
      "Every node writes its own shards. Citus commits transactions across shards with two-phase commit.",
      "Takes over from Azure Cosmos DB for PostgreSQL, which is being retired.",
    ]);
  }

  // Azure DocumentDB
  {
    const s = contentSlide(pres, { section: "01 Architecture", title: "Azure DocumentDB: MongoDB on PostgreSQL, sharded with Citus", source: "Microsoft Learn: Azure DocumentDB at a glance. github.com/documentdb/documentdb (README, AGENTS.md)." });
    node(pres, s, 0.6, 1.6, 7.4, 0.45, "client", "MongoDB drivers, mongosh, Compass");
    arrow(pres, s, 4.3, 2.05, 4.3, 2.3);
    node(pres, s, 0.6, 2.3, 7.4, 0.45, "endpoint", "MongoDB wire protocol 5.0 to 8.0", null, 12);
    arrow(pres, s, 4.3, 2.75, 4.3, 3.0);
    node(pres, s, 0.6, 3.0, 7.4, 0.65, "compute", "Gateway (pg_documentdb_gw)", "turns MongoDB requests into PostgreSQL queries", 13);
    arrow(pres, s, 1.75, 3.65, 1.75, 3.9);
    arrow(pres, s, 4.3, 3.65, 4.3, 3.9);
    arrow(pres, s, 6.85, 3.65, 6.85, 3.9);
    ["Shard 1", "Shard 2", "Shard 3"].forEach((name, i) => {
      node(pres, s, 0.6 + i * 2.55, 3.9, 2.3, 0.9, "writer", name, "PostgreSQL with pg_documentdb", 13);
      arrow(pres, s, 1.75 + i * 2.55, 4.8, 1.75 + i * 2.55, 5.05);
      node(pres, s, 0.6 + i * 2.55, 5.05, 2.3, 0.5, "storage", "Up to 32 TB per node", null, 11.5);
    });
    s.addText("Multi-node layer: Citus, in internal/pg_documentdb_distributed (not in the open-source packages)", { x: 0.6, y: 5.75, w: 7.4, h: 0.4, fontFace: BF, fontSize: 11, italic: true, color: C.slate, margin: 0, valign: "middle" });
    legend(pres, s);
    factsPanel(pres, s, "What matters", [
      "Formerly vCore-based Azure Cosmos DB for MongoDB.",
      "Open-source engine on PostgreSQL, MIT license, Linux Foundation.",
      "About 99% of MongoDB operators, multi-document ACID transactions.",
      "No shard key needed until several TB. Collections reshard online.",
      "Multi-region replicas with failover handled by the service.",
      "Also runs on Arc-enabled Kubernetes and Azure Local (previews).",
    ]);
  }

  // 02 Comparisons
  divider(pres, "02", "Comparisons", "Inside Fabric, Azure against Fabric, then HorizonDB against Flexible Server.");

  {
    const s = contentSlide(pres, { section: "02 Comparisons, inside Fabric (1 of 2)", title: "SQL database is ready for production, HorizonDB is a preview", source: "Microsoft Learn: Fabric SQL database limitations, billing, backup. Fabric HorizonDB docs. Ignite announcement for the 5-minute pause." });
    table(s, ["", "Fabric SQL database", "Fabric HorizonDB"], [
      ["Engine", "Azure SQL Database engine, T-SQL", "PostgreSQL 17 (we saw 17.11 HorizonDB)"],
      ["Status", "Generally available", "Public preview since Ignite, 17 Nov 2026"],
      ["Protocol and tools", "TDS on port 1433. SSMS, VS Code MSSQL, SQL Server drivers", "PostgreSQL on port 5432. psql, psycopg, VS Code PostgreSQL extension"],
      ["Who can connect", "Entra users, groups and service principals, with T-SQL permissions", "Only the identity that created the database, during the preview"],
      ["Compute", "Autoscale up to 32 vCores with a cap you set. Released after 15 minutes idle", "Fully managed, nothing to size. Pauses after about 5 minutes idle (announced)"],
      ["Maximum size", "4 TB", "Not published"],
      ["Backups", "Automatic, point-in-time restore 7 days by default, up to 35", "Not guaranteed during the preview"],
    ], { colW: [2.3, 4.9, 4.93], fontSize: 12.5 });
  }

  {
    const s = contentSlide(pres, { section: "02 Comparisons, inside Fabric (2 of 2)", title: "HorizonDB matches SQL database on OneLake, not yet on operations", source: "Microsoft Learn: Fabric SQL database encryption and source control. Fabric HorizonDB encryption. Rayfin 2.0.1 and 2.1.0 package docs." });
    table(s, ["", "Fabric SQL database", "Fabric HorizonDB"], [
      ["Encryption", "Microsoft-managed keys, or your own keys at workspace level", "Microsoft-managed keys. Your own keys are not documented"],
      ["Private network", "Private Link at tenant level, or workspace level (preview)", "Not documented"],
      ["OneLake", "Automatic mirroring to Delta, with a SQL analytics endpoint", "Same, on by default. The endpoint appeared on its own in our workspace"],
      ["Specific features", "GraphQL API from the portal, vector type, Copilot", "Queries on Fabric data (pg_fabric_fdw), pgvector with DiskANN, BM25 search, azure_ai"],
      ["CI/CD", "Git integration and deployment pipelines", "Nothing documented. Creating a database with its schema was rejected in our test"],
      ["Fabric apps (Rayfin)", "Supported. MSSQL is the only dialect documented for Fabric", "Announced as the default database. Rayfin does not support it yet on a capacity workspace"],
      ["Billing", "Capacity units for compute and storage, documented", "Not published"],
    ], { colW: [2.3, 4.9, 4.93], fontSize: 12.5 });
  }

  {
    const s = contentSlide(pres, { section: "02 Comparisons, Azure and Fabric", title: "Same engine: Azure gives you the controls, Fabric manages them for you", source: "Microsoft Learn: Azure HorizonDB limits, compute nodes, scale compute, endpoints, HA, quickstart. Fabric REST API: create and update PostgreSQLDatabase." });
    table(s, ["", "Azure HorizonDB (GA)", "Fabric HorizonDB (preview)"], [
      ["Writes", "One writer node, 2 to 192 vCores (Intel) or up to 96 (AMD)", "One writer, sized by the service in a range it does not publish"],
      ["Resizing", "A new node starts at the new size, then traffic switches. A few seconds of downtime", "Nothing to do, and nothing you can change"],
      ["Reads", "Up to 15 reader nodes on the same storage, one balanced read-only endpoint", "No readers. Heavy reads go to the OneLake mirror or run in the Data Warehouse"],
      ["High availability", "Readers take over. ZoneRedundant or AnyZone, no data loss", "Handled by the service, no settings"],
      ["Storage", "Grows on its own up to 128 TB", "Grows on its own, no published cap"],
      ["Where you configure it", "Portal, REST API 2026-10-01-preview, ARM templates, parameter groups", "Portal or REST API: name, description, folder, optional schema"],
      ["Fixed at creation", "Region, PostgreSQL version (17, 18 in preview), geo-redundant backup", "The workspace, which sets capacity and region"],
      ["Regions", "13 Azure regions", "All Fabric regions per the announcement, following the capacity"],
    ], { colW: [2.3, 4.9, 4.93], fontSize: 12 });
  }

  {
    const s = contentSlide(pres, { section: "02 Comparisons, Azure PostgreSQL (1 of 2)", title: "HorizonDB and Flexible Server are built differently", source: "Microsoft Learn: Azure Database for PostgreSQL read replicas, compute, storage, HA. Azure HorizonDB docs. Ignite session THR884 (third-party recap) for cache and benchmark figures." });
    table(s, ["", "PostgreSQL Flexible Server", "Azure HorizonDB"], [
      ["Architecture", "PostgreSQL on a VM with its own disk. The HA standby keeps its own copy", "Compute separated from a distributed storage layer. One copy shared by every node"],
      ["Versions", "Community PostgreSQL, every supported version, new releases first", "Microsoft's cloud implementation. PostgreSQL 17 and 18 (preview), no in-place major upgrade"],
      ["Compute", "Burstable 1 to 20 vCores. General Purpose and Memory Optimized 2 to 192", "2 to 192 vCores per node (96 on AMD), 8 GB of RAM per vCore, about 4 times the local SSD cache"],
      ["Storage", "A disk you size, with the IOPS you pick, up to 64 TiB", "Grows on its own up to 128 TB, no size or IOPS to pick"],
      ["Read scale-out", "Up to 5 replicas (30 cascading), each with its own billed copy, any region", "Up to 15 reader nodes with no copy, same region only"],
      ["High availability", "Standby in another zone, or the same zone", "Readers take over. Failover announced under 5 seconds, no data loss"],
      ["Writes", "Standard PostgreSQL", "Commit under 1 ms across zones. Up to 8 times the write throughput of self-managed PostgreSQL (Microsoft benchmark)"],
    ], { colW: [2.3, 4.9, 4.93], fontSize: 12 });
  }

  {
    const s = contentSlide(pres, { section: "02 Comparisons, Azure PostgreSQL (2 of 2)", title: "Flexible Server still leads on regions and day-to-day operations", source: "Microsoft Learn: Azure HorizonDB overview (limitations, regions). Tech Community, July 2026: PostgreSQL on Azure, two services." });
    table(s, ["", "Flexible Server", "Azure HorizonDB"], [
      ["AI features", "pgvector, DiskANN, azure_ai", "The same, plus a newer DiskANN with filtering, BM25 ranking, a faster Apache AGE, AI pipelines"],
      ["Operations", "Built-in PgBouncer, VNet integration, maintenance window of your choice, in-place major upgrade", "Not yet: Private Link only, maintenance set by the service, backups kept 35 days at most"],
      ["Regions", "More than 60", "13"],
      ["Entry price", "Burstable tier", "No Burstable tier. Minimum 2 vCores and 16 GB of RAM"],
    ], { colW: [2.3, 4.9, 4.93], fontSize: 12.5 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 4.35, w: 12.13, h: 1.1, fill: { color: C.navy }, line: { color: C.navy } });
    s.addText("Need several regions today? Use Flexible Server: its read replicas can live in other regions and be promoted to writer. HorizonDB answers a regional outage by restoring a geo-redundant backup in the paired region.", { x: 0.9, y: 4.35, w: 11.6, h: 1.1, fontFace: BF, fontSize: 15, color: C.white, margin: 0, valign: "middle" });
    s.addText(runs([
      "Flexible Server: most PostgreSQL workloads, any version, several regions, small budgets.",
      "Azure HorizonDB: large, write-heavy databases in one region. Azure's migration tools move a Flexible Server to it with almost no downtime.",
    ], { fontSize: 13.5, space: 6 }), { x: 0.6, y: 5.6, w: 12.13, h: 0.9, fontFace: BF, margin: 0, valign: "top" });
  }

  // 03 Scaling and sharding
  divider(pres, "03", "Scaling and sharding", "How each service grows, and which ones spread writes across machines.");

  {
    const s = contentSlide(pres, { section: "03 Scaling and sharding", title: "Only Elastic clusters and DocumentDB spread writes across machines", source: "Microsoft Learn: Fabric SQL database, Fabric and Azure HorizonDB, Flexible Server, elastic clusters, Azure DocumentDB." });
    table(s, ["Service", "Writes", "Reads", "Size", "Sharding"], [
      ["Fabric SQL database", "One engine, up to 32 vCores", "SQL analytics endpoint on the OneLake mirror", "4 TB", "None"],
      ["Fabric HorizonDB", "One writer, sized by the service", "OneLake mirror, queries run in the Data Warehouse", "Not published", "None"],
      ["Azure HorizonDB", "One writer, up to 192 vCores", "Up to 15 readers, same region", "128 TB", "Only inside the storage layer, invisible to you"],
      ["Flexible Server", "One primary, up to 192 vCores", "Up to 5 replicas (30 cascading), any region", "64 TiB", "None"],
      ["Elastic clusters", "Every node writes its own shards", "Spread over the nodes (port 7432)", "Grows with the node count", "By row or by schema (Citus)"],
      ["Azure DocumentDB", "Every shard takes writes", "Multi-region replicas", "32 TB per node", "Shard key, online resharding (Citus inside)"],
    ], { colW: [2.3, 2.6, 3.2, 1.6, 2.43], fontSize: 12 });
  }

  {
    const s = contentSlide(pres, { section: "03 Scaling and sharding", title: "Shard SQL with Elastic clusters, MongoDB with DocumentDB", source: "Microsoft Learn: elastic clusters, Azure DocumentDB partitioning and limitations, Cosmos DB in Fabric FAQ. Citus documentation for two-phase commit." });
    table(s, ["Option", "Data and API", "How it shards", "Transactions", "Pick it when"], [
      ["Elastic clusters", "Relational, PostgreSQL SQL", "Distribution column or schema, your choice. Add nodes, then rebalance", "ACID, including across shards", "Relational data outgrows one machine"],
      ["Azure DocumentDB", "JSON documents, MongoDB API", "Shard key, not needed until several TB. Online resharding", "Multi-document ACID, across shards too. 30 seconds max per transaction", "You run MongoDB code"],
      ["Cosmos DB in Fabric", "JSON documents, NoSQL API", "Partition key, managed by the service", "Within one partition key", "You want documents natively in Fabric"],
    ], { colW: [2.2, 2.4, 3.1, 2.4, 2.03], fontSize: 12.5 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 4.55, w: 12.13, h: 1.3, fill: { color: C.navy }, line: { color: C.navy } });
    s.addText("Check whether one machine is enough before you shard. An Azure HorizonDB writer goes up to 192 vCores. Sharding adds distribution keys, co-located tables and cross-shard queries to design and maintain.", { x: 0.9, y: 4.55, w: 11.6, h: 1.3, fontFace: BF, fontSize: 15, color: C.white, margin: 0, valign: "middle" });
  }

  // 04 Fabric HorizonDB in practice
  divider(pres, "04", "Fabric HorizonDB in practice", "What we built in a demo workspace: the data model, the scripts that load it, and what we ran into.");

  {
    const s = contentSlide(pres, { section: "04 Fabric HorizonDB in practice", title: "What we built, and what we ran into", source: "Fabric admin API, Fabric REST API and PostgreSQL sessions on HorizonRetail, 29 and 30 Nov 2026." });
    columnList(s, 0.6, 1.6, 5.7, "Built", [
      "Tenant switch PostgreSQL database (preview) checked through the admin API: on for the whole organization.",
      "Folder HorizonDemo and database HorizonRetail, created with the REST API.",
      "Schema horizon_sample: 20 customers, 16 products, 300 orders, 764 order lines and two views.",
      "Scripts and notebooks in this repository. Both scripts can be rerun safely.",
    ], { fontSize: 13.5 });
    columnList(s, 6.8, 1.6, 5.93, "Ran into", [
      "Creating the database with its schema in one call failed (PgSchemaRequestRejected). Creating it empty, then running the SQL, worked.",
      "The docs do not give the token scope. The one that works is ossrdbms-aad.database.windows.net.",
      "Only the creator can connect, so sharing the item gives nobody else PostgreSQL access.",
      "Task flows have no public API. The Horizon task has to be added in the UI.",
      "Rayfin cannot use HorizonDB yet on a workspace with capacity.",
    ], { fontSize: 13.5 });
  }

  // Physical data model (MPD)
  {
    const s = contentSlide(pres, { section: "04 Fabric HorizonDB in practice", title: "Physical data model (MPD): four tables and two views", source: "Source: pg_constraint, pg_indexes and information_schema on HorizonRetail, 29 Nov 2026. Row counts after load_data.py." });
    const customers = mpdTable(pres, s, { x: 0.6, y: 1.55, name: "customers", count: "20 rows", cols: [
      ["customer_id", "bigint identity", "<pk>"],
      ["customer_name", "text", "<ak>"],
      ["segment", "text"],
      ["country", "text"],
      ["created_at", "timestamptz"],
    ] });
    const products = mpdTable(pres, s, { x: 5.35, y: 1.55, name: "products", count: "16 rows", cols: [
      ["product_id", "bigint identity", "<pk>"],
      ["sku", "text", "<ak>"],
      ["product_name", "text"],
      ["category", "text"],
      ["unit_price", "numeric(10,2)"],
      ["created_at", "timestamptz"],
    ] });
    const y2 = products.y + products.h + 0.45;
    const orders = mpdTable(pres, s, { x: 0.6, y: y2, name: "orders", count: "300 rows", cols: [
      ["order_id", "bigint identity", "<pk>"],
      ["order_reference", "text", "<ak>"],
      ["customer_id", "bigint", "<fk>"],
      ["order_date", "date"],
      ["status", "text"],
      ["total", "numeric(12,2)"],
      ["created_at", "timestamptz"],
    ], index: "index on customer_id, order_date desc" });
    const lines = mpdTable(pres, s, { x: 5.35, y: y2, name: "order_lines", count: "764 rows", cols: [
      ["order_id", "bigint", "<pk,fk1>"],
      ["line_number", "integer", "<pk>"],
      ["product_id", "bigint", "<fk2>"],
      ["quantity", "integer"],
      ["unit_price", "numeric(10,2)"],
    ], index: "index on product_id" });
    arrow(pres, s, 2.4, orders.y, 2.4, customers.y + customers.h);
    arrow(pres, s, 7.15, lines.y, 7.15, products.y + products.h);
    arrow(pres, s, lines.x, lines.rowMid(0), orders.x + orders.w, orders.rowMid(0));
    s.addText("on delete cascade", { x: orders.x + orders.w, y: lines.rowMid(0) - 0.33, w: lines.x - orders.x - orders.w, h: 0.26, fontFace: BF, fontSize: 9, italic: true, color: C.slate, margin: 0, align: "center", valign: "bottom" });
    mpdView(pres, s, { x: 9.45, y: 1.55, w: 3.28, name: "customer_revenue", note: "Reads customers and orders. Cancelled orders are left out.", cols: [
      ["customer_id", "bigint"], ["customer_name", "text"], ["segment", "text"], ["country", "text"], ["order_count", "bigint"], ["total_revenue", "numeric"],
    ] });
    mpdView(pres, s, { x: 9.45, y: y2, w: 3.28, name: "product_sales", note: "Reads products, order_lines and orders. Cancelled orders are left out.", cols: [
      ["product_id", "bigint"], ["sku", "text"], ["product_name", "text"], ["category", "text"], ["units_sold", "bigint"], ["revenue", "numeric"],
    ] });
    const ly = 6.14;
    [["<pk>", " primary key, name underlined", 0.6, 2.7], ["<ak>", " unique key", 3.35, 1.4], ["<fk>", " foreign key", 4.85, 1.5]].forEach(([k, label, x, w]) => {
      s.addText([{ text: k, options: { fontFace: HF, color: C.navy } }, { text: label }], { x, y: ly, w, h: 0.26, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle" });
    });
    arrow(pres, s, 6.45, ly + 0.13, 6.9, ly + 0.13);
    s.addText("reference to the parent table", { x: 7.0, y: ly, w: 2.5, h: 0.26, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle" });
    s.addShape(pres.shapes.RECTANGLE, { x: 9.6, y: ly + 0.05, w: 0.32, h: 0.16, fill: { color: C.white }, line: { color: C.slate, width: 1, dashType: "dash" } });
    s.addText("view", { x: 10.02, y: ly, w: 1.0, h: 0.26, fontFace: BF, fontSize: 10, color: C.slate, margin: 0, valign: "middle" });
    s.addText("Every table column is NOT NULL. bigint identity stands for GENERATED ALWAYS AS IDENTITY. The CHECK constraints are on the next slide.", { x: 0.6, y: ly + 0.3, w: 12.13, h: 0.26, fontFace: BF, fontSize: 10, italic: true, color: C.slate, margin: 0, valign: "middle" });
  }

  // DDL
  {
    const s = contentSlide(pres, { section: "04 Fabric HorizonDB in practice", title: "The DDL behind the model, in horizondb_retail/schema.py", source: "Source: horizondb_retail/schema.py (SCHEMA_FILES, one file per object, views included). load_data.py runs customers, products, orders, order_lines, then the views." });
    codePanel(pres, s, { x: 0.6, y: 1.55, w: 5.915, h: 5.05, title: "customers, orders", lines: [
      "-- tables/customers.sql",
      "CREATE TABLE horizon_sample.customers (",
      "  customer_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
      "  customer_name text NOT NULL UNIQUE,",
      "  segment text NOT NULL CHECK (segment IN",
      "    ('Enterprise', 'Commercial', 'SMB')),",
      "  country text NOT NULL,",
      "  created_at timestamptz NOT NULL DEFAULT now()",
      ");",
      "",
      "-- tables/orders.sql",
      "CREATE TABLE horizon_sample.orders (",
      "  order_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
      "  order_reference text NOT NULL UNIQUE,",
      "  customer_id bigint NOT NULL",
      "    REFERENCES horizon_sample.customers (customer_id),",
      "  order_date date NOT NULL DEFAULT current_date,",
      "  status text NOT NULL CHECK (status IN",
      "    ('open', 'processing', 'completed', 'cancelled')),",
      "  total numeric(12, 2) NOT NULL CHECK (total >= 0),",
      "  created_at timestamptz NOT NULL DEFAULT now()",
      ");",
      "CREATE INDEX ix_orders_customer_date",
      "  ON horizon_sample.orders (customer_id, order_date DESC);",
    ] });
    codePanel(pres, s, { x: 6.815, y: 1.55, w: 5.915, h: 5.05, title: "products, order_lines", lines: [
      "-- tables/products.sql",
      "CREATE TABLE horizon_sample.products (",
      "  product_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
      "  sku text NOT NULL UNIQUE,",
      "  product_name text NOT NULL,",
      "  category text NOT NULL,",
      "  unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),",
      "  created_at timestamptz NOT NULL DEFAULT now()",
      ");",
      "",
      "-- tables/order_lines.sql",
      "CREATE TABLE horizon_sample.order_lines (",
      "  order_id bigint NOT NULL",
      "    REFERENCES horizon_sample.orders (order_id)",
      "    ON DELETE CASCADE,",
      "  line_number integer NOT NULL CHECK (line_number > 0),",
      "  product_id bigint NOT NULL",
      "    REFERENCES horizon_sample.products (product_id),",
      "  quantity integer NOT NULL CHECK (quantity > 0),",
      "  unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),",
      "  PRIMARY KEY (order_id, line_number)",
      ");",
      "CREATE INDEX ix_order_lines_product",
      "  ON horizon_sample.order_lines (product_id);",
    ] });
  }

  // How the scripts run
  {
    const s = contentSlide(pres, { section: "04 Fabric HorizonDB in practice", title: "Two Python scripts create the database and load the data", source: "Source: scripts/provision.py, scripts/load_data.py and requirements.txt in this repository. Output of the run on 29 Nov 2026." });
    const steps = [
      ["1", "Sign in", "Sign in with a device code. The scripts reuse the Azure CLI session, so the code holds no secret. Settings come from a local .env file.", ["az login --use-device-code", "  --tenant <tenant-id>"]],
      ["2", "provision.py", "Creates the HorizonDemo folder and the HorizonRetail database with the Fabric REST API, then polls the long-running operation. A second run reuses both.", ["python scripts/provision.py"]],
      ["3", "load_data.py", "Gets an Entra token for ossrdbms-aad.database.windows.net and connects as the creator. Applies the DDL, upserts the data in one transaction, then runs checks.", ["python scripts/load_data.py"]],
    ];
    steps.forEach(([n, head, text, cmd], i) => {
      const x = 0.6 + i * 4.14, w = 3.85, y = 1.55;
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 3.05, fill: { color: C.white }, line: { color: C.border, width: 0.75 } });
      s.addText(n, { x: x + 0.25, y: y + 0.18, w: 0.45, h: 0.5, fontFace: HF, fontSize: 26, color: C.amber, margin: 0, valign: "middle" });
      s.addText(head, { x: x + 0.7, y: y + 0.18, w: w - 0.95, h: 0.5, fontFace: HF, fontSize: 16, color: C.navy, margin: 0, valign: "middle" });
      s.addText(text, { x: x + 0.25, y: y + 0.8, w: w - 0.5, h: 1.35, fontFace: BF, fontSize: 12, color: C.ink, margin: 0, valign: "top" });
      s.addShape(pres.shapes.RECTANGLE, { x: x + 0.25, y: y + 2.25, w: w - 0.5, h: 0.58, fill: { color: C.navy }, line: { color: C.navy } });
      s.addText(cmd.map((c, j) => ({ text: c, options: { breakLine: j < cmd.length - 1 } })), { x: x + 0.4, y: y + 2.25, w: w - 0.8, h: 0.58, fontFace: "Consolas", fontSize: 10.5, color: C.white, margin: 0, valign: "middle" });
      if (i < steps.length - 1) arrow(pres, s, x + w + 0.04, y + 1.52, x + 4.14 - 0.04, y + 1.52);
    });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 4.85, w: 12.13, h: 1.3, fill: { color: C.zebra }, line: { color: C.border, width: 0.75 } });
    [["20", "customers"], ["16", "products"], ["300", "orders over the last 12 months"], ["764", "order lines"], ["0", "orders whose total differs from their lines"]].forEach(([num, label], i) => {
      const x = 0.85 + i * 2.4;
      s.addText(num, { x, y: 4.95, w: 2.2, h: 0.6, fontFace: HF, fontSize: 28, color: C.navy, margin: 0, valign: "middle" });
      s.addText(label, { x, y: 5.55, w: 2.2, h: 0.52, fontFace: BF, fontSize: 11, color: C.slate, margin: 0, valign: "top" });
    });
    s.addText("Python 3.12 with psycopg, azure-identity and requests. Seed 2026 makes the data repeatable. Order dates count back from the day of the run.", { x: 0.6, y: 6.3, w: 12.13, h: 0.3, fontFace: BF, fontSize: 11, color: C.slate, margin: 0, valign: "middle" });
  }

  // load_data.py
  {
    const s = contentSlide(pres, { section: "04 Fabric HorizonDB in practice", title: "load_data.py: repeatable data, loaded with upserts", source: "Source: scripts/load_data.py and horizondb_retail/data.py. Excerpts, with line breaks adjusted to fit the slide." });
    codePanel(pres, s, { x: 0.6, y: 1.55, w: 5.915, h: 5.05, title: "Generate the orders (data.build_orders)", fontSize: 10, lines: [
      "# load_data.py: fixed seed, same orders every run",
      "orders = data.build_orders(random.Random(2026))",
      "",
      "# build_orders(): 300 orders over the last 365 days",
      "for n in range(count):",
      "    customer = rng.choice(customers)",
      "    offset = rng.randint(0, days - 1)",
      "    if offset < 5:",
      "        status = rng.choice([\"open\", \"processing\"])",
      "    else:",
      "        status = rng.choices(",
      "            [\"completed\", \"processing\", \"open\", \"cancelled\"],",
      "            weights=[72, 8, 12, 8])[0]",
      "    # Enterprise customers get 5 percent off",
      "    discount = 0.95 if customer[1] == \"Enterprise\" else 1.0",
      "    lines = []",
      "    for line_number, product in enumerate(",
      "            rng.sample(PRODUCTS, rng.randint(1, 4)), start=1):",
      "        quantity = rng.randint(1, MAX_QUANTITY[product[2]])",
      "        lines.append((line_number, product[0], quantity,",
      "                      round(product[3] * discount, 2)))",
      "    total = round(sum(q * p for _, _, q, p in lines), 2)",
      "    # Reference ORD-10001 and up, date = today - offset",
    ] });
    codePanel(pres, s, { x: 6.815, y: 1.55, w: 5.915, h: 5.05, title: "Apply the DDL, then upsert", fontSize: 10, lines: [
      "# load_data.py",
      "with db.connect() as conn:",
      "    data.apply_core_schema(conn)  # IF NOT EXISTS",
      "    with conn.transaction(), conn.cursor() as cur:",
      "        data.upsert_customers(cur, data.CUSTOMERS)",
      "        data.upsert_products(cur)",
      "        data.upsert_orders(cur, orders)",
      "",
      "# data.upsert_customers(): upsert on the name",
      "cur.executemany(",
      "    \"\"\"INSERT INTO horizon_sample.customers",
      "           (customer_name, segment, country)",
      "       VALUES (%s, %s, %s)",
      "       ON CONFLICT (customer_name) DO UPDATE",
      "       SET segment = EXCLUDED.segment,",
      "           country = EXCLUDED.country\"\"\",",
      "    customers)",
      "",
      "# data.upsert_orders(): orders keyed on order_reference,",
      "# then the lines of those orders are replaced",
      "cur.execute(\"DELETE FROM horizon_sample.order_lines\"",
      "            \" WHERE order_id = ANY(%s)\",",
      "            (list(order_ids.values()),))",
    ] });
  }

  {
    const s = contentSlide(pres, { section: "04 Fabric HorizonDB in practice", title: "Extensions: installed, allowed, and visible only", source: "pg_extension, pg_available_extensions and the server allowlist (azure.extensions) on HorizonRetail. Docs: check the released catalog before CREATE EXTENSION." });
    columnList(s, 0.6, 1.6, 3.8, "Installed", [
      "vector 0.8.7 and pg_diskann 0.7.3",
      "pg_textsearch 1.5.1 (BM25)",
      "azure_ai 2.5.6",
      "pg_durable 0.2.7 (not in the Fabric docs)",
      "pg_fabric_fdw, fabric_dw server",
      "azure_cdc (OneLake mirror)",
      "pg_qs, pg_stat_statements",
      "pg_trgm",
    ], { fontSize: 13 });
    columnList(s, 4.75, 1.6, 4.0, "Allowed, not installed", [
      "age (graph, Cypher)",
      "postgis and its add-ons",
      "pg_cron, pg_partman",
      "azure_storage (COPY from Blob)",
      "postgres_fdw, dblink",
      "orafce (Oracle functions)",
      "pgaudit, pgcrypto",
      "hypopg, pg_repack",
      "citext, hstore, ltree, unaccent, uuid-ossp",
    ], { fontSize: 13 });
    columnList(s, 9.1, 1.6, 3.63, "Visible, not allowed", [
      "timescaledb",
      "pg_duckdb",
      "plv8",
      "pgrouting",
      "rdkit",
      "hll, topn",
      "pg_ivm",
    ], { fontSize: 13 });
  }

  // 05 Extension library
  divider(pres, "05", "Extension library", "One slide per installed extension: what it does, a scenario on the HorizonRetail data, and an example.");

  extSlide(pres, {
    title: "vector and pg_diskann: semantic search on the catalog",
    does: [
      "vector stores embeddings and compares them: cosine (<=>), Euclidean (<->), inner product (<#>).",
      "pg_diskann adds a DiskANN index for large vector sets. HNSW and IVFFlat come with vector.",
      "Installed: vector 0.8.7, pg_diskann 0.7.3.",
    ],
    scenario: "A customer types \"light bike for city commuting\". The app should return E-Bike City M, although no word of the request appears in the product name.",
    notes: [
      "ai.embed returns real[], so cast it to vector. Size the column for your embedding model (1536 here).",
      "The DiskANN operator classes also exist for halfvec, which stores each dimension in half the space.",
    ],
    code: [
      "-- One embedding per product",
      "ALTER TABLE horizon_sample.products",
      "  ADD COLUMN embedding vector(1536);",
      "UPDATE horizon_sample.products",
      "SET embedding = ai.embed(product_name)::vector;",
      "",
      "-- DiskANN index for cosine distance",
      "CREATE INDEX products_embedding_idx",
      "  ON horizon_sample.products",
      "  USING diskann (embedding vector_cosine_ops);",
      "",
      "-- Closest products to a free-text request",
      "SELECT product_name",
      "FROM horizon_sample.products",
      "ORDER BY embedding <=>",
      "  ai.embed('light bike for city commuting')::vector",
      "LIMIT 5;",
    ],
    source: "Sources: pgvector on GitHub, Azure HorizonDB AI overview, HorizonRetail catalog (pg_extension, pg_opclass, ai.embed).",
    url: "https://github.com/pgvector/pgvector",
  });

  extSlide(pres, {
    title: "pg_textsearch: keyword search ranked like a search engine",
    does: [
      "Adds a bm25 index type and the <@> operator, which orders rows by BM25 relevance.",
      "Each index has its own text search configuration, english in this example.",
      "Installed: pg_textsearch 1.5.1.",
    ],
    scenario: "Support staff search the catalog with exact words such as \"mountain\" or \"helmet\". Results come back ranked by relevance instead of a plain LIKE match.",
    notes: [
      "Scores come back negative: the lower the score, the better the match.",
      "With bound parameters, wrap the text in to_bm25query(text, index) so the planner finds the index.",
      "azure_ai adds ai.search() for hybrid search, keywords and vectors merged by rank.",
    ],
    code: [
      "-- BM25 index on product names",
      "CREATE INDEX products_name_bm25",
      "  ON horizon_sample.products",
      "  USING bm25 (product_name)",
      "  WITH (text_config = 'english');",
      "",
      "-- Most relevant products first",
      "SELECT product_name",
      "FROM horizon_sample.products",
      "ORDER BY product_name <@> 'mountain'",
      "LIMIT 5;",
      "",
      "-- Same query, index named explicitly",
      "SELECT product_name",
      "FROM horizon_sample.products",
      "ORDER BY product_name <@>",
      "  to_bm25query('helmet', 'products_name_bm25')",
      "LIMIT 5;",
    ],
    source: "Sources: pg_textsearch README on GitHub, HorizonRetail catalog (bm25 access method, to_bm25query signatures).",
    url: "https://github.com/timescale/pg_textsearch",
  });

  extSlide(pres, {
    title: "azure_ai: call AI models from SQL",
    does: [
      "Calls models from SQL: ai.embed, ai.generate, ai.extract, ai.is_true and ai.rank.",
      "model_registry.model_add maps an alias such as default-chat to your Azure OpenAI deployment.",
      "azure_cognitive calls Azure AI services for sentiment, PII detection, translation and summaries.",
    ],
    scenario: "Marketing wants a one-line pitch for each bike, and a list of the bikes meant for city riding. Both come from SQL, without an application tier in between.",
    notes: [
      "Models you register yourself need an API key: managed identity is refused for them. Keyless tenants call the models from Python instead.",
      "The model runs in your own Azure resource, which bills the tokens. Keep keys out of saved SQL.",
    ],
    code: [
      "-- Assumes a chat model registered as",
      "-- 'default-chat' with model_registry.model_add",
      "",
      "-- One sales sentence per bike",
      "SELECT product_name,",
      "       ai.generate('One sales sentence for: '",
      "                   || product_name) AS pitch",
      "FROM horizon_sample.products",
      "WHERE category = 'Bikes';",
      "",
      "-- Yes or no question, row by row",
      "SELECT product_name",
      "FROM horizon_sample.products",
      "WHERE category = 'Bikes'",
      "  AND ai.is_true(product_name",
      "                 || ' is meant for city riding');",
    ],
    source: "Sources: Azure HorizonDB AI overview, Fabric HorizonDB extensions, HorizonRetail catalog (azure_ai 2.5.6 signatures).",
    url: "https://learn.microsoft.com/en-us/azure/horizondb/ai/ai-overview",
  });

  extSlide(pres, {
    title: "pg_durable: workflows written in SQL",
    does: [
      "Builds workflows from functions in the df schema: steps (df.sql, df.http), sequences, branches, loops, timers and signals.",
      "df.start launches a run and returns its id. df.status and df.result follow it.",
      "Installed: pg_durable 0.2.7. Run state is stored in the database.",
    ],
    scenario: "After the daily load, refresh a revenue summary table, then call a webhook so the sales dashboard knows the numbers are ready.",
    notes: [
      "Not in the Fabric HorizonDB docs yet. The example uses the functions in the catalog, so test it before you depend on it.",
      "Azure HorizonDB documents pg_durable 0.2.9 as durable SQL workflows.",
    ],
    code: [
      "-- Refresh a summary, then call a webhook",
      "-- (assumes a daily_revenue table exists)",
      "SELECT df.start(",
      "  df.seq(",
      "    df.sql($$",
      "      INSERT INTO horizon_sample.daily_revenue",
      "      SELECT current_date - 1, sum(total)",
      "      FROM horizon_sample.orders",
      "      WHERE order_date = current_date - 1$$),",
      "    df.http('https://<endpoint>/revenue-ready')),",
      "  'daily-revenue');",
      "",
      "-- Follow the run with the returned id",
      "SELECT df.status('<instance-id>');",
    ],
    source: "Sources: HorizonRetail catalog (df schema signatures), Azure HorizonDB extension list. The Fabric HorizonDB docs do not cover pg_durable yet.",
    url: "https://learn.microsoft.com/en-us/azure/horizondb/extensions/concepts-extensions-versions",
  });

  extSlide(pres, {
    title: "pg_fabric_fdw: query Fabric data from PostgreSQL",
    does: [
      "Reads Fabric SQL endpoints, such as a Warehouse, as foreign tables.",
      "Each database has a managed server, fabric_dw, pointing at its own mirrored SQL analytics endpoint. Leave it as is.",
      "IMPORT FOREIGN SCHEMA brings in only the tables you list.",
    ],
    scenario: "A data science team scores churn in a Warehouse. The order application joins its live customers with that score in one PostgreSQL query.",
    notes: [
      "Foreign tables are read-only: no INSERT, UPDATE, DELETE, MERGE or COPY.",
      "The wrapper reuses the session token: connect with a Power BI audience token. customer_signals is an example table.",
    ],
    code: [
      "-- Register the Warehouse as a server",
      "CREATE SERVER signals_dw",
      "  FOREIGN DATA WRAPPER pg_fabric_fdw",
      "  OPTIONS (endpoint '<warehouse-sql-endpoint>',",
      "           database '<warehouse-name>');",
      "",
      "CREATE SCHEMA IF NOT EXISTS fabric_sales;",
      "IMPORT FOREIGN SCHEMA dbo",
      "  LIMIT TO (customer_signals)",
      "  FROM SERVER signals_dw INTO fabric_sales;",
      "",
      "-- Live customers with their churn score",
      "SELECT c.customer_name, s.churn_score",
      "FROM horizon_sample.customers c",
      "JOIN fabric_sales.customer_signals s",
      "  ON s.customer_id = c.customer_id;",
    ],
    source: "Sources: Query Fabric data from Fabric HorizonDB, Fabric HorizonDB extensions (Microsoft Learn).",
    url: "https://learn.microsoft.com/en-us/fabric/database/horizondb/query-fabric-data",
  });

  extSlide(pres, {
    title: "azure_cdc: tables mirrored to OneLake without a pipeline",
    does: [
      "Copies committed changes to OneLake asynchronously. There is no pipeline to build or schedule.",
      "Mirroring is automatic for eligible tables. The SQL analytics endpoint exposes the copy.",
      "Power BI, Spark and T-SQL read the copy, not the PostgreSQL database.",
    ],
    scenario: "Sales managers want a Power BI report on orders. The report reads the mirror, so the order application never carries the reporting load.",
    notes: [
      "Eligible tables need a stable identity, normally a primary key.",
      "On our preview database the copy stopped after the first load (no replication slot). Watch the status in Fabric.",
    ],
    code: [
      "-- In PostgreSQL: mirror status per table",
      "SELECT *",
      "FROM azure_cdc.get_all_tables_mirror_status();",
      "",
      "-- On the SQL analytics endpoint (T-SQL)",
      "SELECT TOP 5 c.customer_name,",
      "       SUM(o.total) AS revenue",
      "FROM horizon_sample.orders AS o",
      "JOIN horizon_sample.customers AS c",
      "  ON c.customer_id = o.customer_id",
      "GROUP BY c.customer_name",
      "ORDER BY revenue DESC;",
    ],
    result: "On HorizonRetail: customers, orders and order_lines report OK (HAS_PRIMARY_KEY).",
    source: "Sources: Fabric HorizonDB mirroring overview (Microsoft Learn). Live call to azure_cdc.get_all_tables_mirror_status().",
    url: "https://learn.microsoft.com/en-us/fabric/database/horizondb/mirroring-overview",
  });

  extSlide(pres, {
    title: "pg_qs and pg_stat_statements: find the slow queries",
    does: [
      "pg_qs is the Azure Query Store. It keeps query text, plans and runtime statistics over time, in the query_store schema.",
      "pg_stat_statements keeps running totals per statement since the last reset.",
    ],
    scenario: "After a release, checkout feels slower. The team lists the statements with the highest average time and compares them with the week before.",
    notes: [
      "Fabric hides Query Store text: join query_id with pg_stat_statements to read your own statements.",
      "pg_stat_statements_reset() is not allowed: compare two snapshots instead.",
    ],
    code: [
      "-- Query Store: slowest statements over time.",
      "-- Fabric hides query_sql_text, so read the text",
      "-- of your own statements from pg_stat_statements.",
      "SELECT p.query, sum(q.calls) AS calls,",
      "       round(sum(q.total_time) / sum(q.calls)) AS avg_ms",
      "FROM query_store.qs_view AS q",
      "JOIN (SELECT DISTINCT queryid, query",
      "      FROM pg_stat_statements) AS p",
      "  ON p.queryid = q.query_id",
      "GROUP BY p.query",
      "ORDER BY avg_ms DESC",
      "LIMIT 5;",
      "",
      "-- Running totals since the last reset",
      "SELECT query, calls,",
      "       round(mean_exec_time::numeric, 1) AS avg_ms",
      "FROM pg_stat_statements",
      "ORDER BY total_exec_time DESC",
      "LIMIT 5;",
    ],
    source: "Sources: Query Store for Azure Database for PostgreSQL (Microsoft Learn), pg_stat_statements (PostgreSQL docs).",
    url: "https://learn.microsoft.com/en-us/azure/postgresql/monitor/concepts-query-store",
  });

  extSlide(pres, {
    title: "pg_trgm: find customers despite typos",
    does: [
      "Compares strings by their three-letter groups (trigrams) and returns a similarity score from 0 to 1.",
      "The % operator keeps matches above a threshold, 0.3 by default. A GIN index keeps it fast.",
    ],
    scenario: "A call-center agent types \"Contso Retial\" with two typos. The search still finds Contoso Retail.",
    notes: [
      "Trigrams work on spelling. Use vectors for meaning and BM25 for ranked keywords.",
      "unaccent, which ignores accents, is on the allowlist but not installed.",
    ],
    code: [
      "-- Trigram index on customer names",
      "CREATE INDEX customers_name_trgm",
      "  ON horizon_sample.customers",
      "  USING gin (customer_name gin_trgm_ops);",
      "",
      "-- Typo-tolerant lookup",
      "SELECT customer_name,",
      "       similarity(customer_name,",
      "                  'Contso Retial') AS score",
      "FROM horizon_sample.customers",
      "WHERE customer_name % 'Contso Retial'",
      "ORDER BY score DESC;",
    ],
    result: "On HorizonRetail: Contoso Retail, score 0.38.",
    source: "Sources: pg_trgm (PostgreSQL docs). Live query on HorizonRetail.",
    url: "https://www.postgresql.org/docs/current/pgtrgm.html",
  });

  // 06 Extensions by engine
  divider(pres, "06", "Extensions by engine", "Which capability exists on which service, from the extension lists, the documentation and our live checks.");

  {
    const s = contentSlide(pres, { section: "06 Extensions by engine", title: "The same capabilities, service by service", source: "Sources: the documentation of each service and the HorizonRetail catalog. One link per cell on the next slide." });
    matrix(pres, s, ["Capability (extension)", "Fabric HorizonDB", "Azure HorizonDB", "Flexible Server", "Elastic clusters", "Fabric SQL database", "Azure DocumentDB"], [
      ["Vector search (vector)", ["Yes, 0.8.7", "Y"], ["Yes, 0.8.7", "Y"], ["Yes", "Y"], ["Yes", "Y"], ["Yes, vector type", "Y"], ["Yes", "Y"]],
      ["DiskANN index (pg_diskann)", ["Yes, 0.7.3", "Y"], ["Yes, 0.7.6", "Y"], ["Yes", "Y"], ["Yes", "Y"], ["Yes, vector index", "Y"], ["Yes", "Y"]],
      ["BM25 ranking (pg_textsearch)", ["Yes, 1.5.1", "Y"], ["Yes, 1.5.1", "Y"], ["No", "N"], ["No", "N"], ["Full-text, preview", "P"], ["BM25, preview", "P"]],
      ["AI calls in SQL (azure_ai)", ["Yes, 2.5.6", "Y"], ["Yes, 2.5.6", "Y"], ["Yes", "Y"], ["Yes", "Y"], ["Yes, embeddings and REST", "Y"], ["No, app side", "N"]],
      ["Durable workflows (pg_durable)", ["Installed, not in the docs", "P"], ["Yes, 0.2.9", "Y"], ["No", "N"], ["No", "N"], ["No, use pipelines", "N"], ["No", "N"]],
      ["Query Fabric data (pg_fabric_fdw)", ["Yes", "Y"], ["No", "N"], ["No", "N"], ["No", "N"], ["OneLake files, preview", "P"], ["No", "N"]],
      ["Mirror to OneLake (azure_cdc)", ["Yes, by default", "Y"], ["Fabric mirroring", "Y"], ["Fabric mirroring", "Y"], ["Not documented", "U"], ["Yes, automatic", "Y"], ["No", "N"]],
      ["Query stats (pg_qs, pg_stat_statements)", ["Yes, both", "Y"], ["Yes, both", "Y"], ["Yes, both", "Y"], ["pg_stat_statements only", "P"], ["Query Store", "Y"], ["Logs, Index Advisor", "P"]],
      ["Typo-tolerant search (pg_trgm)", ["Yes", "Y"], ["Yes, 1.6", "Y"], ["Yes", "Y"], ["Yes", "Y"], ["Yes, fuzzy functions", "Y"], ["Fuzzy, preview", "P"]],
    ], "Every Yes and No comes from the service's documentation (extension lists, Applies to sections, feature pages) or from a live check on HorizonRetail. Not documented: neither the Fabric mirroring docs nor the elastic cluster docs mention elastic clusters (searched on 29 Nov 2026).");
  }

  {
    const s = contentSlide(pres, { section: "06 Extensions by engine", title: "Where each cell of the matrix comes from", source: "Checked on 29 Nov 2026. Preview features change, so check these pages again before a production decision." });
    linkGroups(s, 0.6, 1.55, 3.85, [
      { head: "Fabric HorizonDB", items: [
        ["Extensions in the preview", "https://learn.microsoft.com/en-us/fabric/database/horizondb/extensions"],
        ["Mirroring to OneLake", "https://learn.microsoft.com/en-us/fabric/database/horizondb/mirroring-overview"],
        ["Query Fabric data (pg_fabric_fdw)", "https://learn.microsoft.com/en-us/fabric/database/horizondb/query-fabric-data"],
        ["HorizonRetail catalog, checked live", null],
      ] },
      { head: "Azure HorizonDB", items: [
        ["Extensions and versions, pg_durable included", "https://learn.microsoft.com/en-us/azure/horizondb/extensions/concepts-extensions-versions"],
        ["Query Store, opt-in", "https://learn.microsoft.com/en-us/azure/horizondb/monitor/concepts-query-store"],
        ["Overview: Fabric mirroring", "https://learn.microsoft.com/en-us/azure/horizondb/overview/overview"],
        ["AI overview: azure_ai", "https://learn.microsoft.com/en-us/azure/horizondb/ai/ai-overview"],
      ] },
    ]);
    linkGroups(s, 4.74, 1.55, 3.85, [
      { head: "Flexible Server and elastic clusters", items: [
        ["Extensions by PostgreSQL version", "https://learn.microsoft.com/en-us/azure/postgresql/extensions/concepts-extensions-by-engine"],
        ["Query Store", "https://learn.microsoft.com/en-us/azure/postgresql/monitor/concepts-query-store"],
        ["Fabric mirroring for PostgreSQL", "https://learn.microsoft.com/en-us/fabric/mirroring/azure-database-postgresql"],
        ["Fabric mirroring limitations", "https://learn.microsoft.com/en-us/fabric/mirroring/azure-database-postgresql-limitations"],
        ["Elastic clusters: unsupported extensions", "https://learn.microsoft.com/en-us/azure/postgresql/elastic-clusters/concepts-elastic-clusters-limitations"],
      ] },
      { head: "Azure DocumentDB", items: [
        ["Vector search: DiskANN, HNSW, IVF", "https://learn.microsoft.com/en-us/azure/documentdb/vector-search"],
        ["BM25 keyword search, preview", "https://learn.microsoft.com/en-us/azure/documentdb/full-text-search-keyword"],
        ["Fuzzy search, preview", "https://learn.microsoft.com/en-us/azure/documentdb/full-text-search-fuzzy"],
        ["AI frameworks, called from the app", "https://learn.microsoft.com/en-us/azure/documentdb/ai-frameworks"],
        ["Index Advisor, preview", "https://learn.microsoft.com/en-us/azure/documentdb/index-advisor"],
        ["Diagnostic logs: request duration", "https://learn.microsoft.com/en-us/azure/documentdb/how-to-monitor-diagnostics-logs"],
        ["Fabric mirroring: DocumentDB not supported", "https://learn.microsoft.com/en-us/fabric/mirroring/azure-cosmos-db-limitations"],
      ] },
    ]);
    linkGroups(s, 8.88, 1.55, 3.85, [
      { head: "Fabric SQL database", items: [
        ["CREATE VECTOR INDEX: DiskANN, GA", "https://learn.microsoft.com/en-us/sql/t-sql/statements/create-vector-index-transact-sql"],
        ["AI_GENERATE_EMBEDDINGS", "https://learn.microsoft.com/en-us/sql/t-sql/functions/ai-generate-embeddings-transact-sql"],
        ["CREATE EXTERNAL MODEL", "https://learn.microsoft.com/en-us/sql/t-sql/statements/create-external-model-transact-sql"],
        ["sp_invoke_external_rest_endpoint", "https://learn.microsoft.com/en-us/sql/relational-databases/system-stored-procedures/sp-invoke-external-rest-endpoint-transact-sql"],
        ["EDIT_DISTANCE", "https://learn.microsoft.com/en-us/sql/t-sql/functions/edit-distance-transact-sql"],
        ["JARO_WINKLER_SIMILARITY", "https://learn.microsoft.com/en-us/sql/t-sql/functions/jaro-winkler-similarity-transact-sql"],
        ["Query Store", "https://learn.microsoft.com/en-us/sql/relational-databases/performance/monitoring-performance-by-using-the-query-store"],
        ["Data virtualization: OneLake files, preview", "https://learn.microsoft.com/en-us/fabric/database/sql/data-virtualization"],
        ["Feature comparison: full-text in preview, no SQL Agent", "https://learn.microsoft.com/en-us/fabric/database/sql/limitations"],
      ] },
    ]);
  }

  {
    const s = contentSlide(pres, { section: "06 Extensions by engine", title: "Only HorizonDB has BM25, vectors and AI calls in PostgreSQL", source: "Sources: see the previous slide." });
    const rows = [
      ["HorizonDB, Fabric or Azure", "Vectors, DiskANN, BM25 and azure_ai on both. pg_durable is documented on Azure and installed on Fabric. Fabric adds pg_fabric_fdw and mirrors every table to OneLake by default."],
      ["Flexible Server", "Vectors, DiskANN, azure_ai, pg_trgm and Query Store. pg_textsearch, pg_durable and pg_fabric_fdw are not on the list. Fabric mirroring is generally available."],
      ["Elastic clusters", "Flexible Server's extensions, minus Query Store (pg_qs), anon, postgis_topology and TimescaleDB. No documentation on Fabric mirroring."],
      ["Fabric SQL database", "DiskANN vector index (GA), AI_GENERATE_EMBEDDINGS, fuzzy string functions and Query Store. Full-text search and OneLake file queries are in preview."],
      ["Azure DocumentDB", "Vector search with DiskANN or HNSW. BM25 and fuzzy search are in preview. The application calls the models, and Fabric mirroring does not support DocumentDB."],
    ];
    rows.forEach(([head, text], i) => {
      const y = 1.55 + i * 1.0;
      s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y, w: 12.13, h: 0.86, fill: { color: i % 2 ? C.white : C.zebra }, line: { color: C.border, width: 0.75 } });
      s.addText(head, { x: 0.85, y, w: 3.3, h: 0.86, fontFace: HF, fontSize: 15, color: C.navy, margin: 0, valign: "middle" });
      s.addText(text, { x: 4.3, y, w: 8.2, h: 0.86, fontFace: BF, fontSize: 13.5, color: C.ink, margin: 0, valign: "middle" });
    });
  }

  // Sources, with links
  linkSlide(pres, "Sources (1 of 2)", "Microsoft Learn pages behind each statement", [
    { head: "Fabric", items: [
      ["Fabric HorizonDB overview", "https://learn.microsoft.com/en-us/fabric/database/horizondb/overview"],
      ["Fabric HorizonDB extensions", "https://learn.microsoft.com/en-us/fabric/database/horizondb/extensions"],
      ["Fabric HorizonDB mirroring overview", "https://learn.microsoft.com/en-us/fabric/database/horizondb/mirroring-overview"],
      ["Query Fabric data from Fabric HorizonDB", "https://learn.microsoft.com/en-us/fabric/database/horizondb/query-fabric-data"],
      ["Fabric HorizonDB limitations", "https://learn.microsoft.com/en-us/fabric/database/horizondb/limitations"],
      ["Fabric REST API: PostgreSQLDatabase items", "https://learn.microsoft.com/en-us/rest/api/fabric/postgresqldatabase/items"],
      ["Fabric SQL database limitations and feature comparison", "https://learn.microsoft.com/en-us/fabric/database/sql/limitations"],
      ["Fabric SQL database billing", "https://learn.microsoft.com/en-us/fabric/database/sql/usage-reporting"],
      ["Fabric mirroring for Flexible Server", "https://learn.microsoft.com/en-us/fabric/mirroring/azure-database-postgresql"],
      ["Cosmos DB in Fabric FAQ", "https://learn.microsoft.com/en-us/fabric/database/cosmos-db/faq"],
    ] },
    { head: "Azure", items: [
      ["Azure HorizonDB overview", "https://learn.microsoft.com/en-us/azure/horizondb/overview/overview"],
      ["Azure HorizonDB compute nodes", "https://learn.microsoft.com/en-us/azure/horizondb/configure-maintain/concepts-compute-replicas"],
      ["Azure HorizonDB limits", "https://learn.microsoft.com/en-us/azure/horizondb/overview/limits-in-azure-horizondb"],
      ["Azure HorizonDB AI overview", "https://learn.microsoft.com/en-us/azure/horizondb/ai/ai-overview"],
      ["Flexible Server read replicas", "https://learn.microsoft.com/en-us/azure/postgresql/read-replica/concepts-read-replicas"],
      ["Flexible Server compute", "https://learn.microsoft.com/en-us/azure/postgresql/compute-storage/concepts-compute"],
      ["Flexible Server extensions by version", "https://learn.microsoft.com/en-us/azure/postgresql/extensions/concepts-extensions-by-engine"],
      ["Query Store for Azure Database for PostgreSQL", "https://learn.microsoft.com/en-us/azure/postgresql/monitor/concepts-query-store"],
      ["Elastic clusters concepts", "https://learn.microsoft.com/en-us/azure/postgresql/elastic-clusters/concepts-elastic-clusters"],
      ["Elastic clusters limitations", "https://learn.microsoft.com/en-us/azure/postgresql/elastic-clusters/concepts-elastic-clusters-limitations"],
      ["Azure DocumentDB at a glance", "https://learn.microsoft.com/en-us/azure/documentdb/at-a-glance"],
    ] },
  ]);

  linkSlide(pres, "Sources (2 of 2)", "Announcements, code and live checks", [
    { head: "Announcements and code", items: [
      ["HorizonDB on Azure and Fabric (Tech Community, 17 Nov 2026)", "https://techcommunity.microsoft.com/blog/adforpostgresql/horizondb-postgresql-for-enterprises-developers-and-agents-on-azure-and-fabric/4573498"],
      ["What's new in databases at Ignite 2026 (Tech Community)", "https://techcommunity.microsoft.com/blog/AzureSQLBlog/whats-new-in-databases-at-microsoft-ignite-2026-ai-ready-data-for-apps-and-agent/4570764"],
      ["PostgreSQL on Azure, two services (Tech Community, Jul 2026)", "https://techcommunity.microsoft.com/blog/adforpostgresql/postgresql-on-azure-two-services-one-future-proofed-ecosystem/4536578"],
      ["Azure DocumentDB at Ignite 2026 (DocumentDB blog)", "https://devblogs.microsoft.com/documentdb/whats-new-azure-documentdb-ignite-2026/"],
      ["Fabric apps generally available (Fabric blog)", "https://community.fabric.microsoft.com/blog/fbc_fabricupdatesblogs/build-governed-data-apps-with-microsoft-fabric-apps-generally-available/5423011"],
      ["Ignite session THR884, third-party recap", "https://www.ai-news.cz/en/ignite/thr884/"],
      ["documentdb/documentdb on GitHub", "https://github.com/documentdb/documentdb"],
      ["timescale/pg_textsearch on GitHub", "https://github.com/timescale/pg_textsearch"],
      ["pgvector on GitHub", "https://github.com/pgvector/pgvector"],
      ["pg_trgm (PostgreSQL docs)", "https://www.postgresql.org/docs/current/pgtrgm.html"],
      ["pg_stat_statements (PostgreSQL docs)", "https://www.postgresql.org/docs/current/pgstatstatements.html"],
    ] },
    { head: "Checked live on 29 Nov 2026", text: [
      "Fabric admin API: PgSQLDbNativeTenant on for the whole organization.",
      "Fabric REST API: folder and database created. Creating the database with its schema in one call was rejected.",
      "PostgreSQL catalog on HorizonRetail: version, extensions and their function signatures, allowlist, settings. No Citus, no DocumentDB.",
      "Live queries: azure_cdc mirror status, Query Store entries, pg_trgm similarity.",
      "documentdb/documentdb on GitHub: multi-node support through Citus, in internal/pg_documentdb_distributed.",
    ] },
  ]);

  return pres.writeFile({ fileName: OUT }).then(() => console.log(`Written ${OUT}`));
}

main().catch((err) => { console.error(err); process.exit(1); });
