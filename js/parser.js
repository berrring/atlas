export function parseGraphText(raw) {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const nodeMap = new Map();
  const edges = [];

  const ensureNode = (label, level = 2) => {
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `n-${nodeMap.size}`;
    if (!nodeMap.has(id)) {
      nodeMap.set(id, { id, label, level, done: false, desc: 'Imported custom concept node.' });
    }
    return id;
  };

  for (const line of lines) {
    if (line.includes('->')) {
      const parts = line.split('->').map((s) => s.trim()).filter(Boolean);
      for (let i = 0; i < parts.length; i++) {
        const id = ensureNode(parts[i], Math.min(3, i + 1));
        if (i > 0) edges.push([ensureNode(parts[i - 1], Math.min(3, i)), id]);
      }
    } else {
      ensureNode(line.replace(/^[-*]\s*/, ''), 2);
    }
  }
  return { name: 'Custom Import', nodes: [...nodeMap.values()], edges };
}
