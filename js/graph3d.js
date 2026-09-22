export class Graph3D {
  constructor(canvas, onSelect) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSelect = onSelect;
    this.nodes = [];
    this.edges = [];
    this.rotY = 0.45;
    this.rotX = 0.28;
    this.zoom = 1.05;
    this.drag = null;
    this.selectedId = null;
    this.highlightGaps = false;
    this.gapIds = new Set();
    this.routeIds = [];
    this.projected = [];

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindEvents();
    this.loop();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(300, rect.width || 720);
    this.h = Math.max(300, rect.height || 500);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  load(nodes, edges) {
    const n = Math.max(1, nodes.length);
    this.nodes = nodes.map((node, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 135 + (node.level - 2) * 32;
      return {
        ...node,
        x: r * Math.sin(phi) * Math.cos(theta),
        y: (node.level - 2) * 76 + (Math.random() - 0.5) * 24,
        z: r * Math.cos(phi),
        vx: 0, vy: 0, vz: 0,
      };
    });
    this.edges = edges;
    this.selectedId = this.nodes[0]?.id || null;
  }

  resetView() { this.rotY = 0.45; this.rotX = 0.28; this.zoom = 1.05; }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.drag = { x: e.clientX, y: e.clientY, moved: false };
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      if (Math.hypot(dx, dy) > 3) this.drag.moved = true;
      this.rotY += dx * 0.007;
      this.rotX = Math.max(-1.2, Math.min(1.2, this.rotX + dy * 0.007));
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    });
    window.addEventListener('pointerup', (e) => {
      if (this.drag && !this.drag.moved) this.pick(e.clientX, e.clientY);
      this.drag = null;
    });
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom = Math.max(0.55, Math.min(2.1, this.zoom - e.deltaY * 0.001));
    }, { passive: false });
  }

  pick(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    const x = cx - r.left, y = cy - r.top;
    let best = null, bestD = 26;
    for (const p of this.projected) {
      const d = Math.hypot(p.sx - x, p.sy - y);
      if (d < bestD) { bestD = d; best = p.node; }
    }
    if (best) { this.selectedId = best.id; this.onSelect(best); }
  }

  project(n) {
    const cy = Math.cos(this.rotY), sy = Math.sin(this.rotY);
    const cx = Math.cos(this.rotX), sx = Math.sin(this.rotX);
    let x = n.x * cy - n.z * sy;
    let z = n.x * sy + n.z * cy;
    let y = n.y * cx - z * sx;
    z = n.y * sx + z * cx;
    const f = (480 * this.zoom) / (480 + z);
    return { sx: this.w / 2 + x * f, sy: this.h / 2 + y * f, z, scale: f };
  }

  loop() {
    if (!this.drag) this.rotY += 0.0018;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    const byId = new Map(this.nodes.map((n) => [n.id, n]));
    const pMap = new Map();
    this.projected = this.nodes.map((n) => {
      const pr = this.project(n);
      pMap.set(n.id, pr);
      return { node: n, ...pr };
    });

    const routeSet = new Set(this.routeIds);

    // Edges
    for (const [u, v] of this.edges) {
      const a = pMap.get(u), b = pMap.get(v);
      if (!a || !b) continue;
      const onRoute = routeSet.has(u) && routeSet.has(v);
      ctx.strokeStyle = onRoute ? '#141413' : 'rgba(130, 124, 112, 0.34)';
      ctx.lineWidth = onRoute ? 2.4 : 1.2;
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }

    // Painter's sort back-to-front
    this.projected.sort((a, b) => b.z - a.z);
    for (const p of this.projected) {
      const n = p.node;
      const isSel = n.id === this.selectedId;
      const isRoute = routeSet.has(n.id);
      const isGap = this.highlightGaps && this.gapIds.has(n.id);
      const r = (isSel ? 12 : 8.5) * Math.max(0.65, p.scale);

      let fill = n.done ? '#2B6E5B' : '#B8B2A6';
      if (isGap) fill = '#C85A32';
      if (isRoute && !n.done) fill = '#141413';

      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
      ctx.fillStyle = fill; ctx.fill();
      if (isSel || isRoute) {
        ctx.strokeStyle = isSel ? '#C85A32' : '#FFFFFF';
        ctx.lineWidth = 2.5; ctx.stroke();
      }

      ctx.font = `${isSel ? 700 : 500} ${Math.max(10, Math.round(12 * p.scale))}px system-ui, sans-serif`;
      ctx.fillStyle = '#141413';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, p.sx, p.sy - r - 6);
    }

    requestAnimationFrame(() => this.loop());
  }
}
