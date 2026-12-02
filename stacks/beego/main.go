// Notes API on Beego v2: the same three endpoints as the other benchmark stacks.
package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/beego/beego/v2/client/orm"
	"github.com/beego/beego/v2/server/web"
	beectx "github.com/beego/beego/v2/server/web/context"
	_ "github.com/mattn/go-sqlite3"
)

const poolSize = 16

type Note struct {
	Id        int64  `orm:"pk;auto" json:"id"`
	Title     string `orm:"size(120)" json:"title"`
	Body      string `orm:"type(text)" json:"body"`
	CreatedAt int64  `orm:"column(created_at)" json:"created_at"`
}

func (n *Note) TableName() string { return "notes" }

func setup(path string) error {
	orm.RegisterModel(new(Note))
	dsn := "file:" + path + "?_journal_mode=WAL&_synchronous=NORMAL&_busy_timeout=5000"
	if err := orm.RegisterDataBase("default", "sqlite3", dsn, orm.MaxOpenConnections(poolSize), orm.MaxIdleConnections(poolSize)); err != nil {
		return err
	}
	o := orm.NewOrm()
	if _, err := o.Raw("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))").Exec(); err != nil {
		return err
	}
	var count int64
	if err := o.Raw("SELECT count(*) FROM notes").QueryRow(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	tx, err := o.Begin()
	if err != nil {
		return err
	}
	now := time.Now().Unix()
	for n := 1; n <= 10_000; n++ {
		if _, err := tx.Raw("INSERT INTO notes (title, body, created_at) VALUES (?, ?, ?)", fmt.Sprintf("Seed note %d", n), fmt.Sprintf("Deterministic benchmark note %d.", n), now).Exec(); err != nil {
			_ = tx.Rollback()
			return err
		}
	}
	return tx.Commit()
}

func list(ctx *beectx.Context) {
	var notes []Note
	if _, err := orm.NewOrm().QueryTable("notes").OrderBy("-id").Limit(20).All(&notes); err != nil {
		ctx.Output.SetStatus(http.StatusInternalServerError)
		return
	}
	_ = ctx.Output.JSON(notes, false, false)
}

func show(ctx *beectx.Context) {
	id, err := strconv.ParseInt(ctx.Input.Param(":id"), 10, 64)
	if err != nil {
		ctx.Output.SetStatus(http.StatusNotFound)
		return
	}
	var note Note
	switch err := orm.NewOrm().QueryTable("notes").Filter("id", id).One(&note); {
	case errors.Is(err, orm.ErrNoRows):
		ctx.Output.SetStatus(http.StatusNotFound)
	case err != nil:
		ctx.Output.SetStatus(http.StatusInternalServerError)
	default:
		_ = ctx.Output.JSON(note, false, false)
	}
}

func create(ctx *beectx.Context) {
	var input struct {
		Title string `json:"title"`
		Body  string `json:"body"`
	}
	if json.Unmarshal(ctx.Input.RequestBody, &input) != nil || strings.TrimSpace(input.Title) == "" || strings.TrimSpace(input.Body) == "" || len(input.Title) > 120 || len(input.Body) > 2000 {
		ctx.Output.SetStatus(http.StatusUnprocessableEntity)
		return
	}
	note := Note{Title: input.Title, Body: input.Body, CreatedAt: time.Now().Unix()}
	if _, err := orm.NewOrm().Insert(&note); err != nil {
		ctx.Output.SetStatus(http.StatusInternalServerError)
		return
	}
	_ = ctx.Output.JSON(note, false, false)
}

func routes() {
	web.BConfig.RunMode = web.PROD
	web.BConfig.CopyRequestBody = true
	web.BConfig.Log.AccessLogs = false
	web.Get("/api/notes", list)
	web.Post("/api/notes", create)
	web.Get("/api/notes/:id", show)
}

func main() {
	path := os.Getenv("DATABASE_PATH")
	if path == "" {
		path = "bench.sqlite"
	}
	if err := setup(path); err != nil {
		panic(err)
	}
	routes()
	addr := os.Getenv("BIND")
	if addr == "" {
		addr = "127.0.0.1:8004"
	}
	web.Run(addr)
}
