package main

import (
	"bytes"
	"compress/gzip"
	"encoding/json"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
)

func cliGzip(t *testing.T, data []byte) *fstest.MapFile {
	t.Helper()
	var b bytes.Buffer
	writer := gzip.NewWriter(&b)
	if _, err := writer.Write(data); err != nil {
		t.Fatal(err)
	}
	if err := writer.Close(); err != nil {
		t.Fatal(err)
	}
	return &fstest.MapFile{Data: b.Bytes()}
}

func cliCatalog(t *testing.T) fstest.MapFS {
	t.Helper()
	items, files := catalogFixture(t)
	data, err := json.Marshal(map[string]any{"version": "2.3.4", "items": items, "files": files})
	if err != nil {
		t.Fatal(err)
	}
	return fstest.MapFS{"assets/catalog.json.gz": cliGzip(t, data)}
}

func cliSuccess(t *testing.T, src fs.FS, args ...string) string {
	t.Helper()
	var out, errs bytes.Buffer
	if code := runCLI(args, src, &out, &errs); code != 0 || errs.Len() != 0 || out.Len() == 0 {
		t.Fatalf("%v exited %d: %s / %s", args, code, &out, &errs)
	}
	return out.String()
}

func cliError(t *testing.T, src fs.FS, args ...string) string {
	t.Helper()
	var out, errs bytes.Buffer
	if code := runCLI(append(args, "--json"), src, &out, &errs); code != 1 || out.Len() != 0 {
		t.Fatalf("%v exited %d: %s / %s", args, code, &out, &errs)
	}
	var result struct{ Error string }
	if err := json.Unmarshal(errs.Bytes(), &result); err != nil || result.Error == "" {
		t.Fatalf("%v expected JSON error: %s", args, &errs)
	}
	return result.Error
}

func TestCLICatalog(t *testing.T) {
	t.Chdir(t.TempDir())
	src := cliCatalog(t)
	if version := cliSuccess(t, src, "--version"); version != "2.3.4\n" {
		t.Fatal(version)
	}
	if version := cliSuccess(t, src, "--json", "-v"); version != "\"2.3.4\"\n" {
		t.Fatal(version)
	}
	listing := cliSuccess(t, src, "list", "--kind=block")
	for _, part := range []string{"agent-form", "v0.1.0", "创建审批表单", "1 项"} {
		if !strings.Contains(listing, part) {
			t.Fatal(listing)
		}
	}
	before := cliSuccess(t, src, "search", "--kind", "block", "审核", "--json")
	after := cliSuccess(t, src, "--json", "search", "审核", "--kind=block")
	if before != after || !json.Valid([]byte(after)) || !strings.Contains(after, `"count":1`) || strings.Contains(after, "never execute") {
		t.Fatal(after)
	}
	if result := cliSuccess(t, src, "show", "agent-form"); !strings.Contains(result, `"revision": "9428a7c1"`) {
		t.Fatal(result)
	}
	cliSuccess(t, src, "add", "--out", "导出目录", "agent-form")
	if data, err := os.ReadFile("导出目录/blocks/AgentForm.tsx"); err != nil || !bytes.Contains(data, []byte("never execute")) {
		t.Fatalf("%s: %v", data, err)
	}
	cliError(t, src, "add", "agent-form", "--out=导出目录")
}

func TestCLIWithoutAssets(t *testing.T) {
	t.Chdir(t.TempDir())
	src := fstest.MapFS{}
	for _, args := range [][]string{nil, {"--help"}, {"-h"}, {"help"}} {
		if !strings.Contains(cliSuccess(t, src, args...), "tomo-ui search 审批") {
			t.Fatal(args)
		}
	}
	for _, command := range []string{"list", "--version", "workbench"} {
		if msg := cliError(t, src, command); !strings.Contains(msg, "pnpm build:cli") {
			t.Fatal(msg)
		}
	}
	if err := os.WriteFile("Button.tsx", []byte("export function Button(){return <button/>}"), 0600); err != nil {
		t.Fatal(err)
	}
	check := cliSuccess(t, src, "check", "component", "--name", "blue-button", "Button.tsx", "--json")
	if !strings.Contains(check, `"slug":"blue-button"`) {
		t.Fatal(check)
	}
	cliSuccess(t, src, "pack", "--out=投稿.zip", "component", "Button.tsx", "--name=blue-button")
	cliError(t, src, "pack", "component", "Button.tsx", "--out=投稿.zip")
	if _, err := os.Stat("投稿.zip"); err != nil {
		t.Fatal(err)
	}
}

func TestCLIBrand(t *testing.T) {
	t.Chdir(t.TempDir())
	items, files := catalogFixture(t)
	brand := Item{Name: "tomo-friends", Files: []string{"Friends.tsx", "assets/face.webp", "assets/logo.svg"}}
	brand.Meta.Kind = "brand"
	brand.Meta.Keywords = []string{"头像"}
	files["Friends.tsx"] = "export function Friends(){return null}"
	data, err := json.Marshal(map[string]any{"version": "2.3.4", "items": append(items, brand), "files": files})
	if err != nil {
		t.Fatal(err)
	}
	src := fstest.MapFS{"assets/catalog.json.gz": cliGzip(t, data)}
	// Browsing and unrelated exports must work with no image archive.
	if listing := cliSuccess(t, src, "list", "--kind=brand"); !strings.Contains(listing, "tomo-friends") || !strings.Contains(listing, "1 项") {
		t.Fatal(listing)
	}
	for _, term := range []string{"头像", "FACE.webp", "assets/logo.svg"} {
		if search := cliSuccess(t, src, "search", term, "--kind", "brand", "--json"); !strings.Contains(search, `"count":1`) {
			t.Fatal(search)
		}
	}
	if search := cliSuccess(t, src, "search", "Friends.tsx", "--kind", "brand", "--json"); !strings.Contains(search, `"count":0`) {
		t.Fatal(search)
	}
	cliSuccess(t, src, "show", "button")
	cliSuccess(t, src, "add", "button")
	cliError(t, src, "show", brand.Name)
	cliError(t, src, "add", brand.Name)
	for _, bad := range []string{`{}`, `{"assets/face.webp":"bad!"}`, `{"assets/face.webp":"AA==","assets/logo.svg":null}`} {
		src["assets/brand.json.gz"] = cliGzip(t, []byte(bad))
		cliError(t, src, "show", brand.Name)
		cliError(t, src, "add", brand.Name)
	}
	if _, err := os.Stat(brand.Name); !os.IsNotExist(err) {
		t.Fatalf("created output for missing or malformed artwork: %v", err)
	}
	images := map[string][]byte{
		"assets/face.webp":   {0xff, 0x00, 0xdf, 0x1a},
		"assets/logo.svg":    []byte("<svg/>"),
		"assets/unused.webp": {0x42},
	}
	data, err = json.Marshal(images)
	if err != nil {
		t.Fatal(err)
	}
	src["assets/brand.json.gz"] = cliGzip(t, data)
	if show := cliSuccess(t, src, "show", brand.Name, "--json"); !strings.Contains(show, "assets/face.webp") || strings.Contains(show, "unused") {
		t.Fatal(show)
	}
	cliSuccess(t, src, "add", brand.Name)
	cliError(t, src, "add", brand.Name)
	for _, name := range brand.Files {
		want := images[name]
		if name == "Friends.tsx" {
			want = []byte(files[name])
		}
		if got, err := os.ReadFile(filepath.Join(brand.Name, name)); err != nil || !bytes.Equal(got, want) {
			t.Fatalf("changed or missing %s: %v", name, err)
		}
	}
	if _, err := os.Stat(filepath.Join(brand.Name, "assets", "unused.webp")); !os.IsNotExist(err) {
		t.Fatal("unrequested image exported")
	}
	for _, command := range []string{"check", "pack"} {
		cliError(t, src, command, "brand", filepath.Join(brand.Name, "Friends.tsx"))
	}
	for _, name := range []string{"assets/../outside.svg", "assets/FACE.webp", "assets/script.js", "assets/NUL.svg"} {
		images[name] = []byte("invalid")
		bad, err := json.Marshal(images)
		if err != nil {
			t.Fatal(err)
		}
		src["assets/brand.json.gz"] = cliGzip(t, bad)
		item := brand
		item.Files = append(item.Files, name)
		if _, err := catalog(src, "add", []string{item.Name}, "", "unsafe", []Item{item}, files); err == nil {
			t.Errorf("accepted invalid brand asset %q", name)
		}
	}
	if _, err := os.Stat("unsafe"); !os.IsNotExist(err) {
		t.Fatal("created output for invalid brand paths")
	}
}

func TestCLIBadArguments(t *testing.T) {
	t.Chdir(t.TempDir())
	src := cliCatalog(t)
	for _, tc := range []struct{ args, match string }{
		{"unknown", "未知命令"}, {"list --bad", "未知选项"}, {"--version value", "位置参数"},
		{"list --kind", "缺少值"}, {"list --kind --json", "缺少值"}, {"search 审核 --kind=", "缺少值"},
		{"add button --out", "缺少值"}, {"add button --out=a --out b", "重复"},
		{"check block C.tsx --out dir", "不支持"}, {"show button --kind block", "不支持"},
		{"list --kind=block --kind=block", "重复"}, {"list --json", "重复"}, {"--json=true list", "不接受参数"},
		{"workbench --format html", "--format"}, {"workbench --format tomo --out wrong.zip", ".tomo"},
		{"workbench --out ../escape.tomo", "unsafe"}, {"workbench stray", "位置参数"}, {"pack component", "用法"},
		{"check --name", "缺少值"}, {"search --version", "未知选项"},
	} {
		if msg := cliError(t, src, strings.Fields(tc.args)...); !strings.Contains(msg, tc.match) {
			t.Errorf("%s => %s", tc.args, msg)
		}
	}
	var out, errs bytes.Buffer
	if runCLI([]string{"--unknown"}, src, &out, &errs) != 1 || out.Len() != 0 || !strings.HasPrefix(errs.String(), "Tomo UI · ") {
		t.Fatal(&out, &errs)
	}
}

func TestCLIWorkbench(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, kind := range strings.Split(designFormats, "|") {
		data := contributionFixture(t, kind, nil)
		src := fstest.MapFS{"assets/workbench." + kind + ".gz": cliGzip(t, data)}
		args := []string{"workbench"}
		name := "Tomo-Workbench.tomo"
		if kind == "cape" {
			name = "工作台.cape"
			args = append(args, "--out", name, "--format=cape")
		}
		output := cliSuccess(t, src, append(args, "--json")...)
		var result struct {
			Out, Format   string
			Pages, Frames int
		}
		want, _ := filepath.Abs(name)
		if err := json.Unmarshal([]byte(output), &result); err != nil || result.Out != want || result.Format != kind || result.Pages != 1 || result.Frames != 1 {
			t.Fatal(output, err)
		}
		cliError(t, src, args...)
		if saved, err := os.ReadFile(name); err != nil || !bytes.Equal(saved, data) {
			t.Fatalf("%s: output changed (%v)", kind, err)
		}
	}
}

func TestCLIRejectsInvalidAssets(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, file := range []*fstest.MapFile{{Data: []byte("bad gzip")}, cliGzip(t, []byte("not json")), cliGzip(t, []byte("{}"))} {
		cliError(t, fstest.MapFS{"assets/catalog.json.gz": file}, "list")
		cliError(t, fstest.MapFS{"assets/workbench.tomo.gz": file}, "workbench")
	}
	if entries, err := os.ReadDir("."); err != nil || len(entries) != 0 {
		t.Fatal(entries, err)
	}
}
