//go:build integration

package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"debug/buildinfo"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"runtime"
	"strings"
	"testing"
)

// Run against the release index after pnpm build:cli. Only execute the local
// build, after verifying that its bytes match the corresponding download.
func TestOfflineRelease(t *testing.T) {
	root, err := filepath.Abs("../../../.artifacts")
	if err != nil {
		t.Fatal(err)
	}
	read := func(path string) []byte {
		t.Helper()
		data, err := os.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
		return data
	}
	var index struct {
		Version   string
		Downloads []download
	}
	if err := json.Unmarshal(read(filepath.Join(root, "site-meta.json")), &index); err != nil {
		t.Fatal(err)
	}
	publicRelease := os.Getenv("TOMO_UI_PUBLIC") == "1"
	host := target{runtime.GOOS, runtime.GOARCH}
	binary := filepath.Join(root, binaryName(host))
	brandArchive := read(filepath.Join("..", "..", "assets", "brand.json.gz"))
	seen := map[target]bool{}
	for _, d := range index.Downloads {
		data := read(filepath.Join(root, d.Path))
		if seen[d.target] || len(data) != d.Bytes || fmt.Sprintf("%x", sha256.Sum256(data)) != d.SHA256 {
			t.Fatal(d.Path)
		}
		seen[d.target] = true
		archive, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil || len(archive.File) != 1 {
			t.Fatalf("%s: expected a single-file ZIP: %v", d.Path, err)
		}
		entry := archive.File[0]
		if entry.Name != binaryName(d.target) || entry.Mode().Perm() != 0755 {
			t.Fatalf("%s: incorrect binary name or mode", d.Path)
		}
		f, err := entry.Open()
		if err != nil {
			t.Fatal(err)
		}
		exe, err := io.ReadAll(f)
		f.Close()
		if err != nil {
			t.Fatal(err)
		}
		info, err := buildinfo.Read(bytes.NewReader(exe))
		if err != nil {
			t.Fatal(err)
		}
		settings := map[string]string{}
		for _, item := range info.Settings {
			settings[item.Key] = item.Value
		}
		if settings["GOOS"] != d.OS || settings["GOARCH"] != d.Arch || settings["CGO_ENABLED"] != "0" || len(info.Deps) != 0 {
			t.Fatalf("unexpected build in %s", d.Path)
		}
		if !bytes.Contains(exe, brandArchive) {
			t.Fatalf("%s is missing the current embedded brand archive", d.Path)
		}
		if publicRelease {
			if info.Path != publicModule || info.Main.Path != publicModule || settings["-tags"] != "tomo_public" {
				t.Fatalf("%s: unexpected public Go build info", d.Path)
			}
			for _, name := range []string{"catalog.json.gz", "workbench.tomo.gz"} {
				if !bytes.Contains(exe, read(filepath.Join("..", "..", "assets", name))) {
					t.Fatalf("%s: missing public asset %s", d.Path, name)
				}
			}
			for _, text := range []string{"git.sysop.", "bigo.inner", "workbench.cape", "tomo|cape", "tomo or cape", "tomo 或 cape"} {
				if bytes.Contains(exe, []byte(text)) {
					t.Fatalf("%s: contains private or unsupported reference", d.Path)
				}
			}
		}
		if d.target == host && !bytes.Equal(exe, read(binary)) {
			t.Fatal("host package differs from local CLI")
		}
	}
	if len(seen) != 5 {
		t.Fatal("expected five platforms")
	}
	dir := t.TempDir()
	run := func(args ...string) map[string]any {
		t.Helper()
		cmd := exec.Command(binary, append(args, "--json")...)
		cmd.Dir = dir
		cmd.Env = []string{"PATH=" + dir, "HOME=" + dir}
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("%v: %v %s", args, err, out)
		}
		var result map[string]any
		if err := json.Unmarshal(out, &result); err != nil {
			t.Fatalf("%v: %v", args, err)
		}
		return result
	}
	if run("search", "审批", "--kind", "block")["count"].(float64) < 1 {
		t.Fatal("missing approval block")
	}
	brands := map[string]bool{"tomo-brand": true, "tomo-friends": true, "tomo-assistant": true}
	if count := run("list", "--kind", "brand")["count"]; count != float64(len(brands)) {
		t.Fatalf("unexpected brand count: %v", count)
	}
	public := filepath.Join(root, "..", "apps", "web", "public")
	assets := map[string]string{"assets/tomo.svg": filepath.Join(public, "tomo.svg")}
	entries, err := os.ReadDir(filepath.Join(public, "brand"))
	if err != nil {
		t.Fatal(err)
	}
	for _, e := range entries {
		if ext := filepath.Ext(e.Name()); ext == ".webp" || ext == ".svg" {
			assets["assets/"+e.Name()] = filepath.Join(public, "brand", e.Name())
		}
	}
	listing := run("list")
	rows := listing["items"].([]any)
	if len(rows) == 0 || len(rows) != int(listing["count"].(float64)) {
		t.Fatal("incomplete catalog")
	}
	brandCount := 0
	for _, row := range rows {
		slug := row.(map[string]any)["slug"].(string)
		detail := run("show", slug)
		item := run("add", slug)
		if item["slug"] != slug || item["version"] != detail["version"] || item["kind"] != detail["kind"] || !reflect.DeepEqual(detail["files"], item["files"]) {
			t.Fatal(item)
		}
		kind := item["kind"].(string)
		images, components := 0, 0
		for _, file := range item["files"].([]any) {
			name := file.(string)
			data := read(filepath.Join(dir, slug, name))
			if kind == "brand" && strings.HasPrefix(name, "assets/") {
				if assets[name] == "" || !bytes.Equal(data, read(assets[name])) {
					t.Fatalf("%s: %s differs from website artwork", slug, name)
				}
				images++
			}
			if strings.HasSuffix(name, ".tsx") && len(data) > 0 {
				components++
			}
		}
		if kind == "brand" {
			if !brands[slug] || images != len(assets) || components == 0 {
				t.Fatalf("unexpected brand package %q with %d assets and %d TSX files", slug, images, components)
			}
			delete(brands, slug)
			brandCount++
			continue
		}
		file := filepath.Join(slug, item["files"].([]any)[0].(string))
		check := run("check", kind, file, "--name", slug)
		if packed := run("pack", kind, file, "--name", slug); packed["sha256"] != check["sha256"] {
			t.Fatal(packed)
		}
	}
	if len(brands) != 0 {
		t.Fatalf("missing brand packages: %v", brands)
	}
	t.Logf("verified show/add for %d entries, check/pack for %d and exact artwork bytes for %d brand packages", len(rows), len(rows)-brandCount, brandCount)
	wantPages := [][]string{{"01"}, {"02", "03"}, {"04", "05", "06"}, {"07"}, {"08"}}
	formats := []string{"tomo", "cape"}
	if publicRelease {
		formats = []string{"tomo"}
		help, err := exec.Command(binary, "--help").CombinedOutput()
		if err != nil || bytes.Contains(bytes.ToLower(help), []byte("cape")) {
			t.Fatal("public CLI help contains an unsupported format or failed to run")
		}
		for _, args := range [][]string{{"workbench", "--format", "cape"}, {"check", "cape", "a.cape"}, {"pack", "cape", "a.cape"}} {
			cmd := exec.Command(binary, args...)
			cmd.Dir = dir
			output, err := cmd.CombinedOutput()
			if err == nil || len(output) == 0 || bytes.Contains(bytes.ToLower(output), []byte("cape")) {
				t.Fatalf("%v: must reject unsupported format without advertising it", args)
			}
		}
	}
	for _, kind := range formats {
		result := run("workbench", "--format", kind)
		name := "Tomo-Workbench." + kind
		if result["format"] != kind || result["frames"] != float64(8) || result["pages"] != float64(len(wantPages)) {
			t.Fatal(result)
		}
		data := read(filepath.Join(dir, name))
		if !bytes.Equal(data, read(filepath.Join(root, "approved", name))) {
			t.Fatalf("%s differs from the site release", name)
		}
		archive, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil {
			t.Fatal(err)
		}
		manifest, err := fs.ReadFile(archive, "project.json")
		if err != nil {
			t.Fatal(err)
		}
		var project struct {
			Pages []struct{ Frames []struct{ ID string } }
		}
		if err := json.Unmarshal(manifest, &project); err != nil {
			t.Fatal(err)
		}
		gotPages := make([][]string, len(project.Pages))
		for i, page := range project.Pages {
			for _, frame := range page.Frames {
				gotPages[i] = append(gotPages[i], frame.ID)
			}
		}
		if !reflect.DeepEqual(gotPages, wantPages) {
			t.Fatalf("%s: got %v, want %v", name, gotPages, wantPages)
		}
		check := run("check", kind, name)
		packed := run("pack", kind, name, "--out", kind+".zip")
		if check["sha256"] != fmt.Sprintf("%x", sha256.Sum256(data)) || packed["sha256"] != check["sha256"] {
			t.Fatalf("%s checksum mismatch after check or pack", name)
		}
	}
}
