package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/png"
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func putContribution(t *testing.T, file string, data []byte) {
	t.Helper()
	if err := os.WriteFile(file, data, 0600); err != nil {
		t.Fatal(err)
	}
}

const contributionTSX = `throw new Error("never execute"); export function XMLStatusCard(){ return <div>就绪</div> }`

func TestContributionTSX(t *testing.T) {
	t.Chdir(t.TempDir())
	const name = "XMLStatusCard.tsx"
	putContribution(t, name, []byte(contributionTSX))
	for _, kind := range []string{"component", "block", "template"} {
		result, err := contribution("check", kind, name, "", "")
		if err != nil {
			t.Fatal(err)
		}
		m := result.(map[string]any)
		if m["slug"] != "xml-status-card" || m["file"] != name || m["type"] != kind || m["bytes"] != len(contributionTSX) || m["sha256"] != fmt.Sprintf("%x", sha256.Sum256([]byte(contributionTSX))) {
			t.Fatal(m)
		}
	}
	if entries, err := os.ReadDir("."); err != nil || len(entries) != 1 {
		t.Fatal("check should not write files", err)
	}
	putContribution(t, "unrelated.txt", []byte("leave me here"))
	result, err := contribution("pack", "block", name, "status-panel", "")
	if err != nil {
		t.Fatal(err)
	}
	out := result.(map[string]any)["out"].(string)
	if filepath.Base(out) != "status-panel.zip" || !filepath.IsAbs(out) {
		t.Fatal(out)
	}
	verifyContributionZip(t, out, name, "block", "status-panel", []byte(contributionTSX))
	if _, err := contribution("pack", "block", name, "status-panel", ""); !errors.Is(err, os.ErrExist) {
		t.Fatalf("repack: %v", err)
	}
}

func verifyContributionZip(t *testing.T, file, name, kind, slug string, original []byte) {
	t.Helper()
	z, err := zip.OpenReader(file)
	if err != nil {
		t.Fatal(err)
	}
	defer z.Close()
	if len(z.File) != 2 {
		t.Fatalf("expected 2 entries, got %d", len(z.File))
	}
	read := func(name string) []byte {
		t.Helper()
		f, err := z.Open(name)
		if err != nil {
			t.Fatal(err)
		}
		defer f.Close()
		data, err := io.ReadAll(f)
		if err != nil {
			t.Fatal(err)
		}
		return data
	}
	if !bytes.Equal(read(name), original) {
		t.Fatal("pack changed source bytes")
	}
	var m struct {
		Version, Bytes           int
		Type, Slug, File, SHA256 string
	}
	if err := json.Unmarshal(read("manifest.json"), &m); err != nil {
		t.Fatal(err)
	}
	if m.Version != 1 || m.File != name || m.Slug != slug || m.Type != kind || m.Bytes != len(original) || m.SHA256 != fmt.Sprintf("%x", sha256.Sum256(original)) {
		t.Fatal(m)
	}
}

func TestContributionInvalidSources(t *testing.T) {
	t.Chdir(t.TempDir())
	const name = "Card.tsx"
	putContribution(t, name, []byte(contributionTSX))
	if err := os.Mkdir("dir.tsx", 0700); err != nil {
		t.Fatal(err)
	}
	for _, args := range [][5]string{
		{"push", "template", name, "", ""}, {"pack", "other", name, "", ""}, {"pack", "tomo", name, "", ""},
		{"pack", "block", "dir.tsx", "", ""}, {"pack", "block", name, "../escape", ""}, {"pack", "block", name, "bad--slug", ""},
		{"check", "component", name, "", "ignored.zip"}, {"pack", "block", name, "", "../outside.zip"},
		{"pack", "block", name, "", ".git/bad.zip"}, {"pack", "block", name, "", "nope.txt"},
	} {
		if _, err := contribution(args[0], args[1], args[2], args[3], args[4]); err == nil {
			t.Fatalf("accepted %v", args)
		}
	}
	for _, invalid := range []string{"", "\xff", "// export default () => <div/>", "export const x = 5", "\x00" + contributionTSX,
		`import "node:fs";` + contributionTSX, `eval("code");` + contributionTSX, `fetch(url);` + contributionTSX,
		`export default ()=><script>alert(1)</script>`, `export default ()=><a href="https://example.org" />`,
		`export default ()=><img src="//example.org"/>`, `export default () => React.createElement("script", {})`,
		`export default ()=><div dangerouslySetInnerHTML={{__html: text}}/>`} {
		putContribution(t, name, []byte(invalid))
		if _, err := contribution("pack", "block", name, "", "review.zip"); err == nil {
			t.Fatalf("accepted %q", invalid)
		}
	}
	if _, err := os.Stat("review.zip"); !errors.Is(err, os.ErrNotExist) {
		t.Fatal("invalid contribution wrote output")
	}
	putContribution(t, name, []byte(`export default ()=><Link to="/"><svg xmlns="http://www.w3.org/2000/svg"/></Link>`))
	if _, err := contribution("check", "template", name, "", ""); err != nil {
		t.Fatal(err)
	}
}

func TestContributionFixtureData(t *testing.T) {
	t.Chdir(t.TempDir())
	const input = "FileList.tsx"
	const sample = `import {List} from './shared.js'
const file = {
  publicUrl: 'https://assets.example.org/doc.md',
}
export function FileList(){return <List value={file.publicUrl}/>}
`
	putContribution(t, input, []byte(sample))
	got, err := contribution("pack", "block", input, "file-list", "")
	if err != nil {
		t.Fatal(err)
	}
	if got.(map[string]any)["notice"] == nil {
		t.Fatal("missing local import notice")
	}
	verifyContributionZip(t, "file-list.zip", input, "block", "file-list", []byte(sample))
	for _, invalid := range []string{
		strings.Replace(sample, "example.org", "example.org.invalid", 1),
		strings.Replace(sample, "example.org", "outside.invalid", 1),
		strings.Replace(sample, "<List value={file.publicUrl}/>", `<img src="https://assets.example.org/pic.png"/>`, 1),
		sample + "fetch(file.publicUrl)",
	} {
		putContribution(t, input, []byte(invalid))
		if _, err := contribution("check", "block", input, "", ""); err == nil {
			t.Fatal("accepted external resource")
		}
	}
}

func TestContributionSymlinks(t *testing.T) {
	t.Chdir(t.TempDir())
	putContribution(t, "Card.tsx", []byte(contributionTSX))
	for _, name := range []string{"link.tsx", "link.zip"} {
		if err := os.Symlink("Card.tsx", name); err != nil {
			t.Skip(err)
		}
	}
	if _, err := contribution("check", "block", "link.tsx", "", ""); err == nil {
		t.Fatal("accepted input link")
	}
	if _, err := contribution("pack", "block", "Card.tsx", "", "link.zip"); !errors.Is(err, os.ErrExist) {
		t.Fatal(err)
	}
	if content, err := os.ReadFile("Card.tsx"); err != nil || string(content) != contributionTSX {
		t.Fatal("overwrote symlink target")
	}
}

const contributionFrame = "page-1/frame-1/index.html"
const contributionProject = `{"name":"Tomo","pages":[{"id":"p1","name":"组合","frames":[{"id":"05","name":"Light","width":1440,"file":"page-1/frame-1/index.html"}]}]}`

func contributionFixture(t *testing.T, kind string, extra map[string]string) []byte {
	t.Helper()
	var buf bytes.Buffer
	if err := png.Encode(&buf, image.NewGray(image.Rect(0, 0, 1, 1))); err != nil {
		t.Fatal(err)
	}
	files := map[string]string{kind + ".json": `{"format":1,"app":"Tomo"}`, "project.json": contributionProject,
		"tokens.json": `{"tokens":[],"themes":[],"activeThemeId":""}`, "comments.json": "[]",
		"preview.png": buf.String(), "page-1/frame-1/shot.png": buf.String(),
		contributionFrame: `<main data-name="工作台"><span>http://127.0.0.1:4520/mcp</span><svg xmlns="http://www.w3.org/2000/svg"><path fill="url(#local)"/></svg></main>`}
	for k, v := range extra {
		files[k] = v
	}
	buf.Reset()
	w := zip.NewWriter(&buf)
	for name, value := range files {
		writer, err := w.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := io.WriteString(writer, value); err != nil {
			t.Fatal(err)
		}
	}
	if err := w.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestContributionDesign(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, kind := range strings.Split(designFormats, "|") {
		data := contributionFixture(t, kind, nil)
		name := "Tomo-Workbench." + kind
		putContribution(t, name, data)
		result, err := contribution("pack", kind, name, "", kind+".zip")
		if err != nil {
			t.Fatal(err)
		}
		m := result.(map[string]any)
		if m["pages"] != 1 || m["frames"] != 1 {
			t.Fatal(m)
		}
		verifyContributionZip(t, kind+".zip", name, kind, "tomo-workbench", data)
	}
}

func TestContributionInvalidDesigns(t *testing.T) {
	t.Chdir(t.TempDir())
	reject := func(data []byte) {
		t.Helper()
		putContribution(t, "work.tomo", data)
		if _, err := contribution("check", "tomo", "work.tomo", "", ""); err == nil {
			t.Fatal("unexpectedly accepted unsafe design")
		}
	}
	reject([]byte("not a ZIP"))
	reject(contributionFixture(t, "cape", nil))
	for _, extra := range []map[string]string{
		{"tomo.json": `{"format":2}`}, {"project.json": "{"}, {"project.json": `{"name":"empty","pages":[]}`},
		{"project.json": strings.Replace(contributionProject, "index.html", "missing.html", 1)},
		{"tokens.json": "["}, {"comments.json": "oops"}, {"preview.png": "not an image"},
		{"../bad.js": "hidden"}, {"extra.js": "hidden"}, {contributionFrame: "not markup"},
		{contributionFrame: `<body onload="bad()">no</body>`}, {contributionFrame: `<script>bad()</script>`},
		{contributionFrame: `<img src="https://example.org/a">`}, {contributionFrame: `<a href="//example.org">`},
		{contributionFrame: `<style>body{background:url(https://example.org)}</style>`},
	} {
		reject(contributionFixture(t, "tomo", extra))
	}
	// Change central-directory sizes without allocating large test payloads.
	for _, size := range []uint32{contributionLimit, contributionLimit + 1} {
		data := contributionFixture(t, "tomo", nil)
		for offset := bytes.Index(data, []byte("PK\x01\x02")); offset >= 0; {
			binary.LittleEndian.PutUint32(data[offset+24:], size)
			offset += 4
			next := bytes.Index(data[offset:], []byte("PK\x01\x02"))
			if next < 0 {
				break
			}
			offset += next
		}
		putContribution(t, "work.tomo", data)
		if _, err := contribution("check", "tomo", "work.tomo", "", ""); err == nil || !(strings.Contains(err.Error(), "512 MiB") || strings.Contains(err.Error(), "oversized")) {
			t.Fatalf("size preflight: %v", err)
		}
	}
}
