package main

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/sqlite"
)

func TestNotesAPI(t *testing.T) {
	app, err := laravel.New(laravel.Options{
		Env: config.NewEnv(map[string]string{
			"APP_ENV": "production", "APP_DEBUG": "false", "APP_URL": "http://127.0.0.1",
			"DATABASE_URL":       "sqlite:" + filepath.Join(t.TempDir(), "test.sqlite") + "?_pragma=synchronous%28NORMAL%29",
			"DB_MAX_CONNECTIONS": "16",
		}),
		Drivers: []db.Driver{sqlite.Driver},
		Routes:  laravel.Routes{API: api},
		Logger:  slog.New(slog.NewTextHandler(io.Discard, nil)),
	})
	if err != nil {
		t.Fatal(err)
	}
	defer app.Close()
	if err := setup(app.Context(t.Context())); err != nil {
		t.Fatal(err)
	}
	pool := db.From(app.Context(t.Context())).Pool()
	if got := pool.Stats().MaxOpenConnections; got != 16 {
		t.Fatalf("pool max open connections = %d, want 16", got)
	}
	for pragma, want := range map[string]int{"synchronous": 1, "busy_timeout": 5000} {
		var got int
		if err := pool.QueryRowContext(t.Context(), "PRAGMA "+pragma).Scan(&got); err != nil {
			t.Fatal(err)
		}
		if got != want {
			t.Fatalf("PRAGMA %s = %d, want %d", pragma, got, want)
		}
	}
	var journal string
	if err := pool.QueryRowContext(t.Context(), "PRAGMA journal_mode").Scan(&journal); err != nil {
		t.Fatal(err)
	}
	if journal != "wal" {
		t.Fatalf("PRAGMA journal_mode = %q, want wal", journal)
	}
	server := httptest.NewServer(app)
	defer server.Close()

	res, err := http.Get(server.URL + "/api/notes")
	if err != nil {
		t.Fatal(err)
	}
	var notes []Note
	if err := json.NewDecoder(res.Body).Decode(&notes); err != nil {
		body, _ := io.ReadAll(res.Body)
		t.Fatalf("list decode: status=%d body=%s err=%v", res.StatusCode, body, err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusOK || len(notes) != 20 || notes[0].Title != "Seed note 10000" {
		t.Fatalf("list: status=%d len=%d first=%+v", res.StatusCode, len(notes), notes[0])
	}

	res, err = http.Get(server.URL + "/api/notes/5")
	if err != nil {
		t.Fatal(err)
	}
	var note Note
	if err := json.NewDecoder(res.Body).Decode(&note); err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusOK || note.ID != 5 || note.Title != "Seed note 5" {
		t.Fatalf("show: status=%d note=%+v", res.StatusCode, note)
	}
	res, err = http.Get(server.URL + "/api/notes/999999")
	if err != nil {
		t.Fatal(err)
	}
	if res.StatusCode != http.StatusNotFound {
		res.Body.Close()
		t.Fatalf("missing: status=%d", res.StatusCode)
	}
	res.Body.Close()

	res, err = http.Post(server.URL+"/api/notes", "application/json", strings.NewReader(`{"title":"Benchmark note","body":"Hi"}`))
	if err != nil {
		t.Fatal(err)
	}
	if err := json.NewDecoder(res.Body).Decode(&note); err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusOK || note.ID != 10001 || note.Title != "Benchmark note" || note.Body != "Hi" {
		t.Fatalf("create: status=%d note=%+v", res.StatusCode, note)
	}

	res, err = http.Post(server.URL+"/api/notes", "application/json", strings.NewReader(`{"title":" ","body":"Hi"}`))
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusUnprocessableEntity {
		t.Fatalf("validation: status=%d", res.StatusCode)
	}
}
