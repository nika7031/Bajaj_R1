const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Validating edge
function isValid(edge) {
  const e = edge.trim();
  return /^[A-Z]->[A-Z]$/.test(e) && e[0] !== e[3];
}

// Graph with multi- parent
function buildAdj(edges) {
  const graph = {};
  const childParent = {}; 
  edges.forEach((edge) => {
    const [p, c] = edge.split("->");
    if (childParent[c]) return;
    childParent[c] = p;
    if (!graph[p]) graph[p] = [];
    graph[p].push(c);
    if (!graph[c]) graph[c] = [];
  });

  return graph;
}

// to get all nodes 
function dfsComponent(node, graph, visited, comp) {
  if (visited.has(node)) return;
  visited.add(node);
  comp.add(node);

  for (let nei of graph[node]) {
    dfsComponent(nei, graph, visited, comp);
  }
  // reversing edges 
  for (let key in graph) {
    if (graph[key].includes(node)) {
      dfsComponent(key, graph, visited, comp);
    }
  }
}
// Detecting cycle
function detectCycle(node, graph, visited, stack) {
  if (stack.has(node)) return true;
  if (visited.has(node)) return false;
  visited.add(node);
  stack.add(node);
  for (let nei of graph[node]) {
    if (detectCycle(nei, graph, visited, stack)) return true;
  }
  stack.delete(node);
  return false;
}

// tree
function makeTree(node, graph) {
  const result = {};
  for (let child of graph[node]) {
    result[child] = makeTree(child, graph);
  }
  return result;
}
// Depth calculation
function calcDepth(node, graph) {
  if (graph[node].length === 0) return 1;
  let max = 0;
  for (let child of graph[node]) {
    max = Math.max(max, calcDepth(child, graph));
  }
  return 1 + max;
}

app.post("/bfhl", (req, res) => {
  const data = req.body.data || [];

  let valid = [];
  let invalid = [];
  let duplicates = [];

  const seen = new Set();

  // validation and duplicates
  data.forEach((item) => {
    const trimmed = item.trim();

    if (!isValid(trimmed)) {
      invalid.push(item);
    } else if (seen.has(trimmed)) {
      if (!duplicates.includes(trimmed)) duplicates.push(trimmed);
    } else {
      seen.add(trimmed);
      valid.push(trimmed);
    }
  });

  // graph
  const graph = buildAdj(valid);
  const allNodes = Object.keys(graph);
  let visited = new Set();
  let hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let maxDepth = 0;
  let largestRoot = "";

  // finding components
  for (let node of allNodes) {
    if (visited.has(node)) continue;
    let comp = new Set();
    dfsComponent(node, graph, visited, comp);
    const compNodes = Array.from(comp);
    // finding root
    let childSet = new Set();
    compNodes.forEach((n) => {
      graph[n].forEach((c) => childSet.add(c));
    });

    let roots = compNodes.filter((n) => !childSet.has(n));
    let root;
    if (roots.length === 0) {
      root = compNodes.sort()[0]; // cycle case
    } else {
      root = roots.sort()[0];
    }

    // cycle check
    const hasCycle = detectCycle(root, graph, new Set(), new Set());
    if (hasCycle) {
      totalCycles++;
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true,
      });
    } else {
      totalTrees++;

      const tree = {};
      tree[root] = makeTree(root, graph);
      const d = calcDepth(root, graph);
      if (d > maxDepth || (d === maxDepth && root < largestRoot)) {
        maxDepth = d;
        largestRoot = root;
      }
      hierarchies.push({
        root,
        tree,
        depth: d,
      });
    }
  }

  res.json({
    user_id: "parnikasharma_11102005",
    email_id: "ps8759@srmist.edu.in",
    college_roll_number: "RA2311029010054",
    hierarchies,
    invalid_entries: invalid,
    duplicate_edges: duplicates,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestRoot,
    },
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});