package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
)

type parseRequest struct {
	Text string `json:"text"`
}

type routeRequest struct {
	Graph    Graph  `json:"graph"`
	TargetID string `json:"targetId"`
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func main() {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"service": "atlas-go", "status": "ok"})
	})

	mux.HandleFunc("GET /api/domains", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, DefaultDomains())
	})

	mux.HandleFunc("POST /api/graph/parse", func(w http.ResponseWriter, r *http.Request) {
		var req parseRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
			return
		}
		writeJSON(w, http.StatusOK, ParseOutline(req.Text))
	})

	mux.HandleFunc("POST /api/graph/route", func(w http.ResponseWriter, r *http.Request) {
		var req routeRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
			return
		}
		writeJSON(w, http.StatusOK, SolveRoute(req.Graph, req.TargetID))
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}
	log.Printf("ATLAS Go API listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mux))
}
