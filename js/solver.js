export function findGaps(nodes, edges) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const gapIds = new Set();
  for (const [from, to] of edges) {
    const f = byId.get(from);
    const t = byId.get(to);
    if (f && t && !f.done) gapIds.add(f.id);
    if (t && !t.done && f && f.done) gapIds.add(t.id);
  }
  return gapIds;
}

export function computeStudyRoute(nodes, edges, targetId = null) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const prereqs = new Map(nodes.map((n) => [n.id, []]));
  for (const [u, v] of edges) {
    if (prereqs.has(v)) prereqs.get(v).push(u);
  }

  const visited = new Set();
  const order = [];
  const dfs = (id) => {
    if (visited.has(id) || !byId.has(id)) return;
    visited.add(id);
    for (const p of prereqs.get(id) || []) dfs(p);
    if (!byId.get(id).done) order.push(id);
  };

  if (targetId && byId.has(targetId)) {
    dfs(targetId);
  } else {
    nodes.filter((n) => !n.done).sort((a, b) => a.level - b.level).forEach((n) => dfs(n.id));
  }
  return order;
}
