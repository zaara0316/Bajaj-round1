/**
 * Utility functions for tree processing
 */

const validateNode = (entry) => {
  if (typeof entry !== 'string') return { valid: false, reason: 'Not a string' };
  const trimmed = entry.trim();
  if (trimmed === '') return { valid: false, reason: 'Empty string' };
  
  // Pattern X->Y where X and Y are single uppercase letters
  const regex = /^([A-Z])->([A-Z])$/;
  const match = trimmed.match(regex);
  
  if (!match) {
    return { valid: false, reason: 'Invalid format' };
  }
  
  const parent = match[1];
  const child = match[2];
  
  if (parent === child) {
    return { valid: false, reason: 'Self-loop' };
  }
  
  return { valid: true, parent, child, original: trimmed };
};

const buildHierarchies = (data) => {
  const invalid_entries = [];
  const duplicate_edges = [];
  const seen_edges = new Set();
  const seen_children = new Map(); // child -> parent
  const valid_edges = [];
  const all_nodes = new Set();

  data.forEach((entry) => {
    const result = validateNode(entry);
    if (!result.valid) {
      invalid_entries.push(entry);
      return;
    }

    const edge = `${result.parent}->${result.child}`;
    if (seen_edges.has(edge)) {
      duplicate_edges.push(entry);
      return;
    }

    seen_edges.add(edge);
    
    // Diamond case check: "first-encountered parent edge wins; subsequent parent edges for that child are silently discarded"
    if (seen_children.has(result.child)) {
      // Discard silently as per rules
      return;
    }

    seen_children.set(result.child, result.parent);
    valid_edges.push({ parent: result.parent, child: result.child });
    all_nodes.add(result.parent);
    all_nodes.add(result.child);
  });

  // Group into disconnected components
  const adj = {};
  all_nodes.forEach(node => adj[node] = []);
  valid_edges.forEach(edge => {
    adj[edge.parent].push(edge.child);
  });

  // To find independent groups, we treat it as an undirected graph for grouping
  const undirectedAdj = {};
  all_nodes.forEach(node => undirectedAdj[node] = new Set());
  valid_edges.forEach(edge => {
    undirectedAdj[edge.parent].add(edge.child);
    undirectedAdj[edge.child].add(edge.parent);
  });

  const visited = new Set();
  const groups = [];

  all_nodes.forEach(node => {
    if (!visited.has(node)) {
      const group = [];
      const queue = [node];
      visited.add(node);
      while (queue.length > 0) {
        const curr = queue.shift();
        group.push(curr);
        undirectedAdj[curr].forEach(neighbor => {
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push(neighbor);
          }
        });
      }
      groups.push(group);
    }
  });

  const hierarchies = [];
  let total_cycles = 0;

  groups.forEach(group => {
    // A root is a node that never appears as a child in ANY valid edge within this group
    // Wait, the rule says "A root is a node that never appears as a child in any valid edge."
    const groupNodes = new Set(group);
    const childrenInGroup = new Set();
    valid_edges.forEach(edge => {
      if (groupNodes.has(edge.child)) {
        childrenInGroup.add(edge.child);
      }
    });

    const roots = group.filter(node => !childrenInGroup.has(node)).sort();
    
    let root;
    if (roots.length > 0) {
      root = roots[0]; // Lexicographically smallest if multiple roots? "lexicographically smallest node as root" applies to pure cycles. 
      // Actually, if there are multiple "potential" roots in a disconnected component where some parts are cyclic? 
      // The rules say: "A root is a node that never appears as a child in any valid edge."
      // If there are multiple nodes that satisfy this, the prompt doesn't explicitly say which one to pick for the hierarchy object, 
      // but usually the first one in the group or smallest. 
    } else {
      root = group.sort()[0]; // Pure cycle case: lexicographically smallest
    }

    // Cycle detection for this group
    const hasCycle = detectCycle(group, adj);
    
    if (hasCycle) {
      total_cycles++;
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
    } else {
      const tree = {};
      const buildTree = (node) => {
        const subtree = {};
        (adj[node] || []).forEach(child => {
          subtree[child] = buildTree(child);
        });
        return subtree;
      };
      
      const treeStructure = {};
      treeStructure[root] = buildTree(root);
      
      const depth = calculateDepth(root, adj);
      
      hierarchies.push({
        root,
        tree: treeStructure,
        depth
      });
    }
  });

  const validTrees = hierarchies.filter(h => !h.has_cycle);
  let largest_tree_root = "";
  if (validTrees.length > 0) {
    // Sort by depth (desc), then by root (asc)
    const sorted = [...validTrees].sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.root.localeCompare(b.root);
    });
    largest_tree_root = sorted[0].root;
  }

  return {
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees: validTrees.length,
      total_cycles,
      largest_tree_root
    }
  };
};

const detectCycle = (nodes, adj) => {
  const visited = new Set();
  const recStack = new Set();

  const isCyclic = (node) => {
    if (!visited.has(node)) {
      visited.add(node);
      recStack.add(node);

      const neighbors = adj[node] || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor) && isCyclic(neighbor)) {
          return true;
        } else if (recStack.has(neighbor)) {
          return true;
        }
      }
    }
    recStack.delete(node);
    return false;
  };

  for (const node of nodes) {
    if (isCyclic(node)) return true;
  }
  return false;
};

const calculateDepth = (root, adj) => {
  if (!root) return 0;
  
  const getDepth = (node) => {
    const neighbors = adj[node] || [];
    if (neighbors.length === 0) return 1;
    let maxChildDepth = 0;
    neighbors.forEach(child => {
      maxChildDepth = Math.max(maxChildDepth, getDepth(child));
    });
    return 1 + maxChildDepth;
  };
  
  return getDepth(root);
};

module.exports = {
  buildHierarchies
};
