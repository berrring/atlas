package main

import "testing"

func TestParseOutline(t *testing.T) {
	g := ParseOutline("API -> Auth -> JWT\nAPI -> Rate Limiter")
	if len(g.Nodes) != 4 {
		t.Fatalf("expected 4 nodes, got %d", len(g.Nodes))
	}
	if len(g.Edges) != 3 {
		t.Fatalf("expected 3 edges, got %d", len(g.Edges))
	}
}

func TestSolveRouteFindsPrereqs(t *testing.T) {
	g := Graph{
		Nodes: []Node{
			{ID: "a", Label: "A", Level: 1, Done: true},
			{ID: "b", Label: "B", Level: 2, Done: false},
			{ID: "c", Label: "C", Level: 3, Done: false},
		},
		Edges: []Edge{{From: "a", To: "b"}, {From: "b", To: "c"}},
	}
	res := SolveRoute(g, "c")
	if len(res.Route) != 2 || res.Route[0] != "b" || res.Route[1] != "c" {
		t.Fatalf("unexpected route: %v", res.Route)
	}
	if len(res.Gaps) != 1 || res.Gaps[0] != "b" {
		t.Fatalf("unexpected gaps: %v", res.Gaps)
	}
}
