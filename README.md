# ATLAS — 3D Knowledge Graph Explorer

Interactive **3D Knowledge Graph** for mapping topics, technical domains, or codebase architectures. Highlights unmastered knowledge gaps and computes optimal topological study routes.

**Live Demo:** https://berrring.github.io/atlas/

## Core Features
- Interactive 3D orbit/zoom Canvas graph with painter's depth sorting
- 4 built-in domains (*System Design*, *Machine Learning*, *3D Graphics*, *Product Strategy*)
- Live `A -> B` outline importer for custom knowledge or repository graphs
- Knowledge gap highlighter & topological prerequisite route solver

## Backend (`backend/`) — Go 1.23 (`net/http`, zero external deps)
- `GET /api/health` — service status
- `GET /api/domains` — built-in knowledge domains
- `POST /api/graph/parse` — parse `A -> B` outlines into normalized nodes & edges
- `POST /api/graph/route` — detect knowledge gaps and solve topological study routes

```bash
cd backend && go test -v ./... && go run .
```
