// Select elements
const svg = d3.select("#svgGraph");
const outputArea = document.getElementById("outputBox");
const nodeInput = document.getElementById("nodesInput");
const edgeInput = document.getElementById("edgesInput");
const rootInput = document.getElementById("rootNode");
const updateButton = document.getElementById("updateGraph");
const clearLog = document.getElementById("clearLog");
//const dijkstraButton = document.getElementById("runDijkstra");
const saveButton = document.getElementById("saveSvg");

const saveJsonButton = document.getElementById("saveJson");
const loadJsonButton = document.getElementById("loadJson");
const loadJsonFile = document.getElementById("loadJsonFile");

// Groups
const linkGroup = svg.append("g").attr("class", "links");
const labelGroup = svg.append("g").attr("class", "labels");
const nodeGroup = svg.append("g").attr("class", "nodes");

// Add arrowhead marker
svg.append("defs").append("marker")
  .attr("id", "arrowhead")
  .attr("viewBox", "0 -5 10 10")
  .attr("refX", 28) // adjust based on node radius
  .attr("refY", 0)
  .attr("markerWidth", 5)
  .attr("markerHeight", 5)
  .attr("orient", "auto")
  .append("path")
  .attr("d", "M0,-5L10,0L0,5")
  .attr("fill", "#0a498dff");

svg.append("defs").append("marker")
  .attr("id", "arrowhead-start")
  .attr("viewBox", "0 -5 10 10")
  .attr("refX", -18)   // negative so it sits just outside node
  .attr("refY", 0)
  .attr("markerWidth", 5)
  .attr("markerHeight", 5)
  .attr("orient", "auto")
  .append("path")
  .attr("d", "M10,-5L0,0L10,5")
  .attr("fill", "#0a498dff");

// Graph data
let nodes = [];
let links = [];
let simulation;

function parseInput() {
  nodes = nodeInput.value.trim().split(/\s+/).map(id => ({ id }));
  links = edgeInput.value.trim().split("\n").map(line => {
    const [source, target, weight] = line.trim().split(/\s+/);
    return { source, target, weight: +weight };
  });
}

function updateGraph() {
  parseInput();

  // Clear old
  nodeGroup.selectAll("*").remove();
  linkGroup.selectAll("*").remove();
  labelGroup.selectAll("*").remove();

  // Draw links
  const graphType = getGraphType();
  const link = linkGroup.selectAll("path")
    .data(links)
    .enter()
    .append("path")
    .attr("class", "link")
    .attr("marker-start", graphType === "undirected" ? "url(#arrowhead-start)" : null)
    .attr("marker-end", "url(#arrowhead)");


  // Edge labels
  const edgeLabels = labelGroup.selectAll("text")
    .data(links)
    .enter()
    .append("text")
    .attr("class", "edge-label")
    .text(d => d.weight);

  // Draw nodes
  const node = nodeGroup.selectAll("g")
    .data(nodes)
    .enter().append("g")
    .call(d3.drag()
      .on("start", dragstarted)
      .on("drag", dragged)
      .on("end", dragended));

  node.append("circle")
    .attr("r", 22)
    .attr("class", "node");

  node.append("text")
    .attr("class", "label")
    .attr("dy", 4)
    .text(d => d.id);

  // Force simulation
  simulation = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id(d => d.id).distance(120))
    .force("charge", d3.forceManyBody().strength(-400))
    .force("center", d3.forceCenter(+svg.attr("width") / 2, +svg.attr("height") / 2))
    .on("tick", ticked);

  function ticked() {
    link.attr("d", d => {
      const dx = d.target.x - d.source.x;
      const dy = d.target.y - d.source.y;
      const dr = Math.sqrt(dx * dx + dy * dy);
      return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
    });

    edgeLabels
      .attr("x", d => (d.source.x + d.target.x) / 2 + (d.target.y - d.source.y) * 0.1)
      .attr("y", d => (d.source.y + d.target.y) / 2 + (d.source.x - d.target.x) * 0.1);

    node.attr("transform", d => `translate(${d.x},${d.y})`);
  }
  logMessage("Graph plotted with " + nodes.length + " nodes and " + links.length + " edges.");
}

function dragstarted(event, d) {
  if (!event.active) simulation.alphaTarget(0.3).restart(); // reheat simulation
  d.fx = d.x;
  d.fy = d.y;
}

function dragged(event, d) {
  d.fx = event.x;
  d.fy = event.y;
}

function dragended(event, d) {
  if (!event.active) simulation.alphaTarget(0); // let it cool slowly
d.fx = d.x;  // keep only the dragged node fixed
  d.fy = d.y;
}
//Directed graph
function dijkstraDirected(nodes, edges, rootId) {

  const adj = {};
  nodes.forEach(n => adj[n.id] = []);
  edges.forEach(l => adj[l.source].push({ node: l.target, weight: l.weight }));
//console.log(adj);
  const dist = {};
  const prev = {};
  nodes.forEach(n => { dist[n.id] = Infinity; prev[n.id] = null; });
  dist[rootId] = 0;

  const pq = new Set(nodes.map(n => n.id));
//console.log(dist);
//    console.log(prev);
//console.log(pq);
  logMessage("==Running Dijkstra's SPF Algorithm=====");
  let i=1;
  while (pq.size) {
    let u = [...pq].reduce((a, b) => dist[a] < dist[b] ? a : b);
    pq.delete(u);

    adj[u].forEach(v => {
      const alt = dist[u] + v.weight;
      if (alt < dist[v.node]) {
        dist[v.node] = alt;
        prev[v.node] = u;
      }
    });
    logMessage("Loop "+i+ ":"+JSON.stringify(dist));
    i++;
  }
  logMessage("==============Algorithm Ended================");
  outputResults(dist, prev, rootId);
}
//Undirected graph
function dijkstraUndirected(nodes, edges, rootId) {
  // Build adjacency list for undirected graph
  const adj = {};
  nodes.forEach(n => adj[n.id] = []);

  edges.forEach(l => {
    const cost = parseFloat(l.weight);
    adj[l.source].push({ node: l.target, cost });
    adj[l.target].push({ node: l.source, cost }); // add reverse edge
  });

  // Dijkstra
  const dist = {};
  const prev = {};
  const Q = new Set(nodes.map(n => n.id));

  nodes.forEach(n => dist[n.id] = Infinity);
  dist[rootId] = 0;

  logMessage("==Running Dijkstra's SPF Algorithm=====");
  let i=1;
  while (Q.size) {
    let u = [...Q].reduce((a, b) => (dist[a] < dist[b] ? a : b));
    Q.delete(u);

    adj[u].forEach(({ node: v, cost }) => {
      if (!Q.has(v)) return;
      const alt = dist[u] + cost;
      if (alt < dist[v]) {
        dist[v] = alt;
        prev[v] = u;
      }
    });
    logMessage("Loop "+i+ ":"+JSON.stringify(dist));
    i++;
  }  
  logMessage("==============Algorithm Ended================");
  outputResults(dist, prev, rootId);
}

// Resize textarea to fit content
function autoResizeTextarea(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = textarea.scrollHeight + "px";
}

// Save as SVG with embedded CSS
function saveSvg() {
  const serializer = new XMLSerializer();
  const svgNode = svg.node().cloneNode(true);

  // Embed styles inline
  const style = document.createElement("style");
  style.textContent = `
    .node { fill: #f0e2f3; stroke: #6b1946; stroke-width: 2px; }
    .label { font-size: 13px; text-anchor: middle; pointer-events: none; fill: #000000; font-family: Arial, sans-serif;}
    .link { fill: none; stroke: #0a498dff; stroke-width: 2px; }
    .edge-label { font-size: 12px; fill: #000; pointer-events: none; font-family: Arial, sans-serif;}
  `;
  svgNode.insertBefore(style, svgNode.firstChild);

  const source = serializer.serializeToString(svgNode);
  const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "graph.svg";
  a.click();
  URL.revokeObjectURL(url);
  logMessage("Graph saved as: "+a.download);
}

// --- SAVE JSON ---
function saveJson() {
  parseInput();
  const jsonData = {
    nodes: nodes.map(n => ({ id: n.id, label: n.label })),
    edges: links.map(l => ({ source: l.source, target: l.target, cost: String(l.weight) }))
  };

  const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "graph.json";
  a.click();
  URL.revokeObjectURL(url);
  logMessage("Graph saved as: "+a.download);
}

// --- LOAD JSON ---
function loadJson(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);

      // Populate inputs
      nodeInput.value = data.nodes.map(n => n.id).join(" ");  //.join("\n");
      edgeInput.value = data.edges.map(e => `${e.source} ${e.target} ${e.cost}`).join("\n");
      logMessage("Graph loaded with " + nodes.length + " nodes and " + links.length + " edges.");
      // Update graph
      updateGraph();
      //console.log(nodeInput.value );
    } catch (err) {
      alert("Invalid JSON file.");
      console.error(err);
    }
  };
  reader.readAsText(file);
  
}

function getGraphType() {
   const selected = document.querySelector('input[name="graphType"]:checked');
  return selected ? selected.value : "directed";
}

function outputResults(dist, prev, rootId){
  // Build output
  let output = "Shortest path distances:\n";
  nodes.forEach(n => {
    if (n.id === rootId) return;
    let path = [];
    let u = n.id;
    while (u) {
      path.unshift(u);
      u = prev[u];
    }
    if (path.length && path[0] === rootId) {
      output += `${rootId} → ${n.id} : ${dist[n.id]} | Path: {${path.join(", ")}}\n`;
    } else {
      output += `${rootId} → ${n.id} : unreachable\n`;
    }
  });

  outputArea.value = output.trim();
  autoResizeTextarea(outputArea); // keep growing textarea
}


// Event listeners
document.getElementById("shortestBtn").addEventListener("click", () => {
  const rootId = document.getElementById("rootNode").value.trim();
  if (!rootId) { alert('Enter root node'); return; }
  parseInput();   
  const graphType = getGraphType();
  if (graphType === "directed") {
    dijkstraDirected(nodes, links, rootId);
  } else {
    dijkstraUndirected(nodes, links, rootId);
  }
});
function logMessage(msg) {
  const logBox = document.getElementById("logBox");
  logBox.value += msg + "\n";
  logBox.scrollTop = logBox.scrollHeight; // auto-scroll
}


updateButton.addEventListener("click", updateGraph);
saveButton.addEventListener("click", saveSvg);

saveJsonButton.addEventListener("click", saveJson);
loadJsonButton.addEventListener("click", () => loadJsonFile.click());
loadJsonFile.addEventListener("change", loadJson);
clearLog.addEventListener("click", () => document.getElementById("logBox").value="");
// Listen to radio button change
document.querySelectorAll('input[name="graphType"]').forEach(rb => {
  rb.addEventListener("change", () => {
    updateGraph();
  });
});


// Initial render
logMessage("Graph loaded with " + nodes.length + " nodes and " + links.length + " edges.");
updateGraph();


////
makeLeftResizable("divider1", "controlPane");
makeRightResizable("divider2", "logPane");
