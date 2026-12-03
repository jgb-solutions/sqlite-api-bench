package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"log/slog"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/sqlite"
	"go.laravel.com/model"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

type Note struct {
	ID        int64  `json:"id"`
	Title     string `json:"title"`
	Body      string `json:"body"`
	CreatedAt int64  `json:"created_at"`
}

func (Note) TableName() string { return "notes" }

func api(route *routing.Router, _ *config.Config) {
	route.Get("/notes", list)
	route.Get("/notes/{id}", show)
	route.Post("/notes", create)
}

func list(r *web.Request) *web.Response {
	notes, err := model.Query[Note]().OrderByDesc("id").Limit(20).Get(r)
	if err != nil {
		return web.NoContent().WithStatus(http.StatusInternalServerError)
	}
	return web.JSON(notes)
}

func show(r *web.Request) *web.Response {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		return web.NoContent().WithStatus(http.StatusNotFound)
	}
	note, err := model.Find[Note](r, id)
	if err != nil {
		status := http.StatusInternalServerError
		if db.IsNotFound(err) {
			status = http.StatusNotFound
		}
		return web.NoContent().WithStatus(status)
	}
	return web.JSON(note)
}

func create(r *web.Request) *web.Response {
	var input struct {
		Title string `json:"title"`
		Body  string `json:"body"`
	}
	if json.NewDecoder(r.Body).Decode(&input) != nil || strings.TrimSpace(input.Title) == "" || strings.TrimSpace(input.Body) == "" || len(input.Title) > 120 || len(input.Body) > 2000 {
		return web.NoContent().WithStatus(http.StatusUnprocessableEntity)
	}
	note := Note{Title: input.Title, Body: input.Body, CreatedAt: time.Now().Unix()}
	if err := model.Create(r, &note); err != nil {
		return web.NoContent().WithStatus(http.StatusInternalServerError)
	}
	return web.JSON(note)
}

func setup(ctx context.Context) error {
	if _, err := db.Exec(ctx, `CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL)`); err != nil {
		return err
	}
	count, err := db.Select[int64](ctx, "SELECT count(*) FROM notes")
	if err != nil {
		return err
	}
	if count[0] != 0 {
		return nil
	}
	return db.Transaction(ctx, func(ctx context.Context) error {
		now := time.Now().Unix()
		for n := 1; n <= 10_000; n++ {
			if _, err := db.Exec(ctx, "INSERT INTO notes (title, body, created_at) VALUES (?, ?, ?)", fmt.Sprintf("Seed note %d", n), fmt.Sprintf("Deterministic benchmark note %d.", n), now); err != nil {
				return err
			}
		}
		return nil
	})
}

func main() {
	setDefault("APP_ENV", "production")
	setDefault("APP_DEBUG", "false")
	setDefault("DATABASE_URL", "sqlite:bench.sqlite?_pragma=synchronous%28NORMAL%29")
	setDefault("DB_MAX_CONNECTIONS", "16")
	app, err := laravel.New(laravel.Options{
		Drivers: []db.Driver{sqlite.Driver},
		Routes:  laravel.Routes{API: api},
		Logger:  slog.New(slog.NewTextHandler(io.Discard, &slog.HandlerOptions{Level: slog.LevelError})),
	})
	if err != nil {
		log.Fatal(err)
	}
	defer app.Close()
	if err := setup(app.Context(context.Background())); err != nil {
		log.Fatal(err)
	}
	addr := os.Getenv("BIND")
	if addr == "" {
		addr = "0.0.0.0:9111"
	}
	if err := app.Serve(context.Background(), addr); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

func setDefault(key, value string) {
	if os.Getenv(key) == "" {
		_ = os.Setenv(key, value)
	}
}
