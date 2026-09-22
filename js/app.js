import { DOMAINS } from './domains.js';
import { Graph3D } from './graph3d.js';
import { parseGraphText } from './parser.js';
import { computeStudyRoute, findGaps } from './solver.js';

let currentDomain = structuredClone(DOMAINS.sys);
let selectedNode = currentDomain.nodes[0];

const graph = new Graph3D(document.getElementById('graphCanvas'), (node) => {
  selectedNode = currentDomain.nodes.find((n) => n.id === node.id) || node;
  renderInspector();
});

function refreshGraphState() {
  graph.gapIds = findGaps(currentDomain.nodes, currentDomain.edges);
  graph.nodes.forEach((gn) => {
    const src = currentDomain.nodes.find((x) => x.id === gn.id);
    if (src) gn.done = src.done;
  });
}

function loadDomain(domain) {
  currentDomain = structuredClone(domain);
  selectedNode = currentDomain.nodes[0] || null;
  graph.routeIds = [];
  graph.load(currentDomain.nodes, currentDomain.edges);
  refreshGraphState();
  renderInspector();
  document.getElementById('routeList').innerHTML = '<li class="muted">Click "Compute Study Route" to calculate the topological path through unmastered prerequisites.</li>';
}

function renderInspector() {
  const titleEl = document.getElementById('nodeTitle');
  const descEl = document.getElementById('nodeDesc');
  const metaEl = document.getElementById('nodeMeta');
  const btn = document.getElementById('toggleMasteryBtn');
  if (!selectedNode) { btn.disabled = true; return; }

  titleEl.textContent = selectedNode.label;
  descEl.textContent = selectedNode.desc;
  const prereqs = currentDomain.edges.filter(([, to]) => to === selectedNode.id).map(([f]) => f);
  metaEl.innerHTML = [
    `<span class="chip ${selectedNode.done ? 'ok' : 'gap'}">${selectedNode.done ? 'Mastered' : 'Gap / Pending'}</span>`,
    `<span class="chip">Tier ${selectedNode.level}</span>`,
    `<span class="chip">${prereqs.length} prereqs</span>`,
  ].join('');
  btn.disabled = false;
  btn.textContent = selectedNode.done ? 'Mark as Pending' : 'Mark as Mastered';
}

const domainTabs = document.getElementById('domainTabs');
Object.entries(DOMAINS).forEach(([key, dom], idx) => {
  const b = document.createElement('button');
  b.className = `tab${idx === 0 ? ' active' : ''}`;
  b.textContent = dom.name;
  b.onclick = () => {
    domainTabs.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    loadDomain(dom);
  };
  domainTabs.append(b);
});

document.getElementById('toggleMasteryBtn').onclick = () => {
  if (!selectedNode) return;
  selectedNode.done = !selectedNode.done;
  refreshGraphState();
  renderInspector();
};

const gapsBtn = document.getElementById('gapsBtn');
gapsBtn.onclick = () => {
  graph.highlightGaps = !graph.highlightGaps;
  gapsBtn.classList.toggle('terra', graph.highlightGaps);
  gapsBtn.textContent = graph.highlightGaps ? 'Gaps Highlighted' : 'Highlight Gaps';
};

document.getElementById('routeBtn').onclick = () => {
  const target = selectedNode && !selectedNode.done ? selectedNode.id : null;
  const route = computeStudyRoute(currentDomain.nodes, currentDomain.edges, target);
  graph.routeIds = route;
  const list = document.getElementById('routeList');
  list.innerHTML = route.length
    ? route.map((id) => {
        const n = currentDomain.nodes.find((x) => x.id === id);
        return `<li><strong>${n ? n.label : id}</strong> <span class="muted">Tier ${n ? n.level : ''}</span></li>`;
      }).join('')
    : '<li class="muted">All concepts in this scope are mastered.</li>';
};

document.getElementById('resetBtn').onclick = () => graph.resetView();

document.getElementById('importBtn').onclick = () => {
  const txt = document.getElementById('importBox').value.trim();
  if (!txt) return;
  const custom = parseGraphText(txt);
  if (custom.nodes.length === 0) return;
  domainTabs.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
  loadDomain(custom);
};

loadDomain(DOMAINS.sys);
