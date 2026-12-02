package main

import (
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/beego/beego/v2/server/web"
)

func TestNotesAPI(t *testing.T) {
	if err := setup(filepath.Join(t.TempDir(), "test.sqlite")); err != nil {
		t.Fatal(err)
	}
	routes()
	call := func(method, path, body string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		web.BeeApp.Handlers.ServeHTTP(rec, req)
		return rec
	}
	if r := call("GET", "/api/notes", ""); r.Code != http.StatusOK || !strings.Contains(r.Body.String(), "Seed note 10000") {
		t.Fatalf("list: %d %s", r.Code, r.Body.String()[:min(200, r.Body.Len())])
	}
	if r := call("GET", "/api/notes/5", ""); r.Code != http.StatusOK || !strings.Contains(r.Body.String(), `"Seed note 5"`) {
		t.Fatalf("show: %d %s", r.Code, r.Body.String())
	}
	if r := call("GET", "/api/notes/999999", ""); r.Code != http.StatusNotFound {
		t.Fatalf("missing: %d", r.Code)
	}
	if r := call("POST", "/api/notes", `{"title":"Benchmark note","body":"Hi"}`); r.Code != http.StatusOK || !strings.Contains(r.Body.String(), `"id":10001`) {
		t.Fatalf("create: %d %s", r.Code, r.Body.String())
	}
	if r := call("POST", "/api/notes", `{"title":"","body":"Hi"}`); r.Code != http.StatusUnprocessableEntity {
		t.Fatalf("validation: %d", r.Code)
	}
}
