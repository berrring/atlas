package main

import (
	"regexp"
	"sort"
	"strings"
)

type Node struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Level int    `json:"level"`
	Done  bool   `json:"done"`
}

type Edge struct {
	From string `json:"from"`
	To   string `json:"to"`
}

type Graph struct {
	Name  string `json:"name"`
	Nodes []Node `json:"nodes"`
	Edges []Edge `json:"edges"`
}

type RouteResult struct {
	Gaps  []string `json:"gaps"`
	Route []string `json:"route"`
}

var nonAlnum = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(label string) string {
	s := strings.ToLower(strings.TrimSpace(label))
	s = nonAlnum.ReplaceAllString(s, "-")
	return strings.Trim(s, "-")
}

func ParseOutline(raw string) Graph {
	lines := strings.Split(raw, "\n")
	nodeIdx := make(map[string]int)
	nodes := make([]Node, 0)
	edges := make([]Edge, 0)

	ensure := func(label string, level int) string {
		lbl := strings.TrimSpace(strings.TrimLeft(label, "-* "))
		id := slugify(lbl)
		if id == "" {
			id = "node"
		}
		if _, ok := nodeIdx[id]; !ok {
			nodeIdx[id] = len(nodes)
			nodes = append(nodes, Node{ID: id, Label: lbl, Level: level, Done: false})
		}
		return id
	}

	for _, line := range lines {
		l := strings.TrimSpace(line)
		if l == "" {
			continue
		}
		if strings.Contains(l, "->") {
			parts := strings.Split(l, "->")
			var prev string
			for i, p := range parts {
				lvl := i + 1
				if lvl > 3 {
					lvl = 3
				}
				id := ensure(p, lvl)
				if i > 0 {
					edges = append(edges, Edge{From: prev, To: id})
				}
				prev = id
			}
		} else {
			ensure(l, 2)
		}
	}

	return Graph{Name: "Custom Import", Nodes: nodes, Edges: edges}
}

func SolveRoute(g Graph, targetID string) RouteResult {
	byID := make(map[string]Node, len(g.Nodes))
	prereqs := make(map[string][]string, len(g.Nodes))
	for _, n := range g.Nodes {
		byID[n.ID] = n
	}
	gapSet := make(map[string]bool)
	for _, e := range g.Edges {
		prereqs[e.To] = append(prereqs[e.To], e.From)
		f, okF := byID[e.From]
		t, okT := byID[e.To]
		if okF && okT && !f.Done {
			gapSet[f.ID] = true
		}
		if okF && okT && f.Done && !t.Done {
			gapSet[t.ID] = true
		}
	}

	visited := make(map[string]bool)
	route := make([]string, 0)
	var dfs func(id string)
	dfs = func(id string) {
		if visited[id] {
			return
		}
		node, ok := byID[id]
		if !ok {
			return
		}
		visited[id] = true
		for _, p := range prereqs[id] {
			dfs(p)
		}
		if !node.Done {
			route = append(route, id)
		}
	}

	if targetID != "" {
		dfs(targetID)
	} else {
		sorted := make([]Node, len(g.Nodes))
		copy(sorted, g.Nodes)
		sort.Slice(sorted, func(i, j int) bool { return sorted[i].Level < sorted[j].Level })
		for _, n := range sorted {
			if !n.Done {
				dfs(n.ID)
			}
		}
	}

	gaps := make([]string, 0, len(gapSet))
	for id := range gapSet {
		gaps = append(gaps, id)
	}
	sort.Strings(gaps)
	return RouteResult{Gaps: gaps, Route: route}
}

func DefaultDomains() []Graph {
	return []Graph{
		{
			Name: "System Design",
			Nodes: []Node{
				{ID: "http", Label: "HTTP / REST", Level: 1, Done: true},
				{ID: "lb", Label: "Load Balancer", Level: 2, Done: true},
				{ID: "cache", Label: "Redis Cache", Level: 2, Done: false},
				{ID: "db", Label: "Relational DB", Level: 2, Done: true},
				{ID: "shard", Label: "Sharding", Level: 3, Done: false},
			},
			Edges: []Edge{
				{From: "http", To: "lb"},
				{From: "lb", To: "cache"},
				{From: "lb", To: "db"},
				{From: "db", To: "shard"},
			},
		},
	}
}
