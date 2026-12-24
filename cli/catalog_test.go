package main

import (
	"encoding/json"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

func catalogFixture(t *testing.T) ([]Item, map[string]string) {
	t.Helper()
	var items []Item
	err := json.Unmarshal([]byte(`[
 {"name":"agent-form","type":"registry:block","title":"AgentForm","description":"创建审批表单",
 "x-tomo":{"slug":"agent-form","kind":"block","category":"Forms","keywords":["审核"],"looks":["glass"],"defaultSize":{"width":480,"height":320}},
 "dependencies":["react"],"registryDependencies":["button"],"files":["blocks/AgentForm.tsx","blocks/shared/style.css"],
 "sourceInfo":{"version":"0.1.0","updatedAt":"2026-12-21T18:30:03+08:00","revision":"9428a7c1"}},
 {"name":"button","type":"registry:ui","x-tomo":{"kind":"component"},"files":["ui/button.tsx"]},
 {"name":"agent-app","type":"registry:block","x-tomo":{"kind":"template"},"files":["templates/App.tsx"]}
 ]`), &items)
	if err != nil {
		t.Fatal(err)
	}
	return items, map[string]string{"blocks/AgentForm.tsx": "throw new Error('never execute')", "blocks/shared/style.css": ".form {}", "ui/button.tsx": "button", "templates/App.tsx": "app"}
}

func TestCatalogBrowse(t *testing.T) {
	items, files := catalogFixture(t)
	for _, tc := range []struct {
		command, query, kind string
		want                 []string
	}{
		{"list", "", "", []string{"agent-form", "button", "agent-app"}},
		{"list", "", "template", []string{"agent-app"}},
		{"search", "AGENT 审核", "block", []string{"agent-form"}},
		{"search", "表单", "", []string{"agent-form"}},
		{"search", "9428A7C1", "", []string{"agent-form"}},
		{"search", "button", "component", []string{"button"}},
		{"search", "never execute", "", []string{}},
	} {
		result, err := catalog(nil, tc.command, strings.Fields(tc.query), tc.kind, "", items, files)
		if err != nil {
			t.Fatal(err)
		}
		listing := result.(map[string]any)
		rows := listing["items"].([]map[string]any)
		if rows == nil || listing["count"] != len(tc.want) || len(rows) != len(tc.want) {
			t.Fatalf("%+v: %v", tc, result)
		}
		for i, row := range rows {
			if row["slug"] != tc.want[i] || row["files"] != nil {
				t.Fatalf("%+v: %v", tc, row)
			}
		}
	}
}

func TestCatalogDetails(t *testing.T) {
	items, files := catalogFixture(t)
	result, err := catalog(nil, "show", []string{"agent-form"}, "", "", items, files)
	if err != nil {
		t.Fatal(err)
	}
	row := result.(map[string]any)
	for k, v := range items[0].SourceInfo {
		if row[k] != v {
			t.Fatalf("missing %s: %v", k, row)
		}
	}
	if !slices.Equal(row["files"].([]string), items[0].Files) || row["defaultSize"].(map[string]int)["width"] != 480 {
		t.Fatal(row)
	}
	data, err := json.Marshal(row)
	if err != nil || strings.Contains(string(data), "never execute") || !strings.Contains(string(data), `"devDependencies":[]`) {
		t.Fatalf("%s: %v", data, err)
	}
}

func TestCatalogAdd(t *testing.T) {
	items, files := catalogFixture(t)
	t.Chdir(t.TempDir())
	for _, out := range []string{"", filepath.Join(t.TempDir(), "copy")} {
		result, err := catalog(nil, "add", []string{"agent-form"}, "", out, items, files)
		if err != nil {
			t.Fatal(err)
		}
		row := result.(map[string]any)
		if out == "" {
			out, _ = filepath.Abs("agent-form")
		}
		if row["out"] != out || !slices.Equal(row["dependencies"].([]string), items[0].Dependencies) || !slices.Equal(row["registryDependencies"].([]string), items[0].RegistryDependencies) {
			t.Fatal(row)
		}
		entries, err := os.ReadDir(out)
		if err != nil || len(entries) != 1 || entries[0].Name() != "blocks" {
			t.Fatalf("unexpected entries %v, %v", entries, err)
		}
		for _, name := range items[0].Files {
			actual, err := os.ReadFile(filepath.Join(out, name))
			if err != nil || string(actual) != files[name] {
				t.Errorf("unexpected source in %s: %v", name, err)
			}
		}
		if _, err := catalog(nil, "add", []string{"agent-form"}, "", out, items, files); !errors.Is(err, fs.ErrExist) {
			t.Fatalf("overwrite: %v", err)
		}
	}
}

func TestCatalogRejectsExistingDestinations(t *testing.T) {
	items, files := catalogFixture(t)
	base := t.TempDir()
	file := filepath.Join(base, "existing")
	if err := os.WriteFile(file, []byte("untouched"), 0600); err != nil {
		t.Fatal(err)
	}
	empty := t.TempDir()
	paths := []string{file, empty}
	link := filepath.Join(base, "link")
	if err := os.Symlink(empty, link); err == nil {
		paths = append(paths, link)
	}
	for _, dest := range paths {
		if _, err := catalog(nil, "add", []string{"agent-form"}, "", dest, items, files); err == nil {
			t.Errorf("accepted %s", dest)
		}
	}
	if data, err := os.ReadFile(file); err != nil || string(data) != "untouched" {
		t.Fatalf("changed existing file: %v", err)
	}
	if entries, err := os.ReadDir(empty); err != nil || len(entries) != 0 {
		t.Fatalf("changed existing folder: %v", err)
	}
}

func TestCatalogInvalidPaths(t *testing.T) {
	items, files := catalogFixture(t)
	out := filepath.Join(t.TempDir(), "new")
	for _, name := range []string{"", "../escape", "/absolute", "C:/outside", `a\..\b`, ".git/config", "a//b", "a/./b", "bad\x00path", "NUL.ts", "blocks", "blocks/AgentForm.tsx", "BLOCKS/agentform.tsx", "blocks/AgentForm.tsx/sub", "missing.ts"} {
		bad := items[0]
		bad.Files = append(slices.Clone(bad.Files), name)
		if name != "missing.ts" {
			files[name] = "blocked"
		}
		if _, err := catalog(nil, "add", []string{bad.Name}, "", out, []Item{bad}, files); err == nil {
			t.Errorf("accepted %q", name)
		}
		if _, err := os.Stat(out); !errors.Is(err, fs.ErrNotExist) {
			t.Fatalf("created output for %q", name)
		}
	}
}

func TestCatalogArguments(t *testing.T) {
	items, files := catalogFixture(t)
	t.Chdir(t.TempDir())
	for _, tc := range []struct{ command, slug, kind, out string }{
		{"list", "", "ui", ""}, {"list", "extra", "", ""}, {"search", "   ", "", ""}, {"show", "missing", "", ""}, {"show", "button", "", "folder"},
		{"add", "", "", ""}, {"add", "button", "component", ""}, {"add", "button", "", "../outside"}, {"add", "button", "", ".git/unsafe"},
		{"add", "button", "", "//network/share"}, {"unknown", "", "", ""},
	} {
		if _, err := catalog(nil, tc.command, strings.Fields(tc.slug), tc.kind, tc.out, items, files); err == nil {
			t.Errorf("accepted %+v", tc)
		}
	}
	if _, err := catalog(nil, "list", nil, "", "", append(items, items[0]), files); err == nil {
		t.Fatal("accepted duplicate slug")
	}
}
