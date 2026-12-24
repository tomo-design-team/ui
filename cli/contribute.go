package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"image/png"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"unicode/utf8"
)

const contributionLimit = 128 << 20 // Same single-entry limit as the design adapter.

var (
	contributionSlug = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)
	unsafeName       = regexp.MustCompile(`(?i)^[. ]|[\\<>:"|?*\x{202a}-\x{202e}\x{2066}-\x{2069}]|^(con|prn|aux|nul|com[1-9]|lpt[1-9])\.`)
	unsafeMarkup     = regexp.MustCompile(`(?i)<\s*(script|iframe|object|embed|base|applet|foreignObject|animate|set)\b|\b(javascript|vbscript):|data:\s*text/(html|javascript)`)
	textControls     = regexp.MustCompile(`[\x00-\x08\x0b\x0e-\x1f\x7f]`)
	markup           = regexp.MustCompile(`(?i)<[a-z][\w.:-]*[\s/>]`)
	jsxExport        = regexp.MustCompile(`\bexport\s+(default\b|(async\s+)?function\b|class\b|const\b|let\b|\{)`)
	jsxComments      = regexp.MustCompile(`(?ms)/\*.*?\*/|^[ \t]*//[^\n]*`)
	unsafeTSX        = regexp.MustCompile(`<\s*link\b|` +
		`\b(dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|srcDoc|document\s*\.\s*write|process\s*\.)|` +
		`\b(require|import|eval|Function|fetch|WebSocket|EventSource|XMLHttpRequest|sendBeacon|Worker)\s*\(|` +
		`\b(setTimeout|setInterval)\s*\(\s*['"\x60]|` +
		`\b(from|import)\s*['"](node:|(child_process|fs|http|https|net|os|path|process|vm|worker_threads)(/|['"]))|` +
		`\bcreateElement\s*\(\s*['"\x60](script|iframe|object|embed|base|link)['"\x60]`)
	svgNamespace = regexp.MustCompile(`\bxmlns(:xlink)?\s*=\s*['"]http://www\.w3\.org/(2000/svg|1999/xlink)['"]`)
	// Reserved demonstration domains in fixture data may be copied as text.
	// Links, imports, CSS URLs and direct network calls still fail preflight.
	exampleDataURL = regexp.MustCompile(`(?m)^[\t ]*[a-zA-Z_$][\w$]*:[\t ]*['"]https://([a-z0-9-]+\.)*example\.(org|com|net)/[a-zA-Z0-9_./-]*['"],[\t ]*\r?$`)
	localImport    = regexp.MustCompile(`\b(?:from|import)\s*['"]\.\.?/`)
	externalTSX    = regexp.MustCompile(`(?i)(https?|wss?|file|ftp)://|(['"\x60]|url\(\s*)//`)
	unsafeHTML     = regexp.MustCompile(`(?i)<\s*(link|meta\s+[^>]*http-equiv)\b|[\s/](on[a-z]+|srcdoc|srcset|formaction)\s*=|@import\b|\b(expression|image-set)\s*\(`)
	htmlResource   = regexp.MustCompile(`(?i)(?:[\s/](?:src|(?:xlink:)?href|poster|background|action)\s*=|url\()\s*['"]?\s*([^\s'"<>)]*)`)
	localImage     = regexp.MustCompile(`(?i)^data:image/(png|gif|jpe?g|webp|avif|svg\+xml)[;,]`)
)

func deriveSlug(stem string) string {
	stem = regexp.MustCompile(`([A-Z]+)([A-Z][a-z])`).ReplaceAllString(stem, "$1-$2")
	stem = regexp.MustCompile(`([0-9a-z])([A-Z])`).ReplaceAllString(stem, "$1-$2")
	return strings.Trim(regexp.MustCompile(`[^a-z0-9]+`).ReplaceAllString(strings.ToLower(stem), "-"), "-")
}

func readContribution(source string) ([]byte, error) {
	before, err := os.Lstat(source)
	if err != nil {
		return nil, err
	}
	if !before.Mode().IsRegular() || before.Size() == 0 || before.Size() > contributionLimit {
		return nil, errors.New("expected a nonempty regular file of at most 128 MiB, without a symlink")
	}
	file, err := os.Open(source)
	if err != nil {
		return nil, err
	}
	defer file.Close()
	now, err := file.Stat()
	if err != nil {
		return nil, err
	}
	if !os.SameFile(before, now) {
		return nil, errors.New("source changed before opening")
	}
	data, err := io.ReadAll(io.LimitReader(file, before.Size()+1))
	if err != nil {
		return nil, err
	}
	if int64(len(data)) != before.Size() {
		return nil, errors.New("source size changed while reading")
	}
	return data, nil
}

// A static preflight, never a compiler or a runtime for contributed code.
func checkContributionText(data []byte, tsx bool) error {
	if !utf8.Valid(data) || textControls.Match(data) {
		return errors.New("expected UTF-8 text")
	}
	text := html.UnescapeString(string(data))
	if unsafeMarkup.MatchString(text) {
		return errors.New("unsafe markup")
	}
	if tsx {
		code := jsxComments.ReplaceAllString(text, "")
		if !jsxExport.MatchString(code) || !(markup.MatchString(code) || strings.Contains(code, "<>") || strings.Contains(code, "createElement(")) {
			return errors.New("expected an exported TSX component")
		}
		resources := exampleDataURL.ReplaceAllString(svgNamespace.ReplaceAllString(text, ""), "")
		if unsafeTSX.MatchString(text) || externalTSX.MatchString(resources) {
			return errors.New("unsafe TSX operation or external resource")
		}
		return nil
	}
	if !markup.MatchString(text) || unsafeHTML.MatchString(text) {
		return errors.New("invalid or unsafe design frame")
	}
	// A URL shown as text (for example the local MCP address) is not a resource.
	for {
		match := htmlResource.FindStringSubmatchIndex(text)
		if match == nil {
			break
		}
		if url := text[match[2]:match[3]]; url != "" && !strings.HasPrefix(url, "#") && !localImage.MatchString(url) {
			return errors.New("external frame resource")
		}
		text = text[match[1]:]
	}
	return nil
}

func contributionEntry(file *zip.File) ([]byte, error) {
	if file == nil {
		return nil, errors.New("missing design archive entry")
	}
	r, err := file.Open()
	if err != nil {
		return nil, err
	}
	defer r.Close()
	data, err := io.ReadAll(io.LimitReader(r, int64(file.UncompressedSize64)+1))
	if err != nil {
		return nil, err
	}
	if uint64(len(data)) != file.UncompressedSize64 {
		return nil, errors.New("unexpected archive entry size")
	}
	return data, nil
}

func checkContributionDesign(kind string, data []byte, summary map[string]any) error {
	archive, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return err
	}
	entries := map[string]*zip.File{}
	var total uint64
	for _, file := range archive.File {
		name := strings.TrimSuffix(file.Name, "/")
		if !fs.ValidPath(name) || name == "." || strings.Contains(name, `\`) || checkPath(name) != nil || entries[name] != nil {
			return errors.New("unsafe or duplicate ZIP path")
		}
		if file.FileInfo().IsDir() && file.UncompressedSize64 == 0 {
			continue
		}
		if !file.Mode().IsRegular() || file.Flags&1 != 0 || file.UncompressedSize64 > contributionLimit {
			return errors.New("invalid or oversized archive entry")
		}
		total += file.UncompressedSize64
		if total > 512<<20 {
			return errors.New("expanded design exceeds 512 MiB")
		}
		entries[name] = file
	}
	readJSON := func(name string, target any) error {
		data, err := contributionEntry(entries[name])
		if err != nil {
			return fmt.Errorf("%s: %w", name, err)
		}
		delete(entries, name)
		if !utf8.Valid(data) || json.Unmarshal(data, target) != nil {
			return fmt.Errorf("invalid %s", name)
		}
		return nil
	}
	var header struct{ Format int }
	if err = readJSON(kind+".json", &header); err != nil {
		return err
	}
	if header.Format != 1 {
		return errors.New("unsupported design format")
	}
	var project struct {
		Name  string
		Pages []struct {
			ID, Name string
			Frames   []struct {
				ID, Name, File string
				Width, X, Y    float64
			}
		}
	}
	if err = readJSON("project.json", &project); err != nil {
		return err
	}
	if strings.TrimSpace(project.Name) == "" {
		return errors.New("missing project name")
	}
	pages, frames := map[string]bool{}, map[string]bool{}
	images := map[string]bool{"preview.png": true}
	for _, p := range project.Pages {
		if strings.TrimSpace(p.ID) == "" || strings.TrimSpace(p.Name) == "" || pages[p.ID] || p.Frames == nil {
			return errors.New("invalid project page")
		}
		pages[p.ID] = true
		for _, f := range p.Frames {
			if strings.TrimSpace(f.ID) == "" || strings.TrimSpace(f.Name) == "" || frames[f.ID] || f.Width <= 0 || path.Base(f.File) != "index.html" {
				return errors.New("invalid design frame")
			}
			frames[f.ID] = true
			content, err := contributionEntry(entries[f.File])
			if err != nil {
				return err
			}
			if err = checkContributionText(content, false); err != nil {
				return fmt.Errorf("%s: %w", f.File, err)
			}
			delete(entries, f.File)
			images[path.Join(path.Dir(f.File), "shot.png")] = true
		}
	}
	if len(frames) == 0 {
		return errors.New("expected at least one design frame")
	}
	for name, file := range entries {
		switch {
		case name == "tokens.json" || name == "comments.json":
			meta, err := contributionEntry(file)
			if err != nil {
				return err
			}
			meta = bytes.TrimSpace(meta)
			if !utf8.Valid(meta) || !json.Valid(meta) || (meta[0] != '{' && meta[0] != '[') {
				return fmt.Errorf("invalid %s", name)
			}
		case images[name]:
			data, err := contributionEntry(file)
			if err != nil {
				return err
			}
			if _, err := png.DecodeConfig(bytes.NewReader(data)); err != nil {
				return fmt.Errorf("invalid image %s", name)
			}
		default:
			return errors.New("unexpected file in design archive")
		}
	}
	summary["pages"], summary["frames"] = len(pages), len(frames)
	return nil
}

func writeContribution(out, file string, manifest, data []byte) error {
	dst, err := os.OpenFile(out, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	w := zip.NewWriter(dst)
	for _, item := range []struct {
		name string
		body []byte
	}{{"manifest.json", manifest}, {file, data}} {
		entry, err := w.Create(item.name)
		if err == nil {
			_, err = entry.Write(item.body)
		}
		if err != nil {
			dst.Close()
			os.Remove(out)
			return err
		}
	}
	if err := errors.Join(w.Close(), dst.Close()); err != nil {
		os.Remove(out)
		return err
	}
	return nil
}

func contribution(command, kind, source, slug, out string) (any, error) {
	if command != "check" && command != "pack" || command == "check" && out != "" {
		return nil, errors.New("expected check or pack, --out is for pack only")
	}
	extension := ".tsx"
	switch {
	case kind == "component", kind == "block", kind == "template":
	case supportedDesign(kind):
		extension = "." + kind
	default:
		return nil, errors.New("expected component, block, template, " + strings.ReplaceAll(designFormats, "|", " or "))
	}
	if err := checkPath(source); err != nil {
		return nil, err
	}
	file := filepath.Base(source)
	if !utf8.ValidString(file) || unsafeName.MatchString(file) || filepath.Ext(file) != extension {
		return nil, fmt.Errorf("expected a single %s file with a safe filename", extension)
	}
	if slug == "" {
		slug = deriveSlug(strings.TrimSuffix(file, extension))
	}
	if len(slug) > 128 || !contributionSlug.MatchString(slug) {
		return nil, errors.New("expected --name with a kebab-case slug of up to 128 characters")
	}
	data, err := readContribution(source)
	if err != nil {
		return nil, err
	}
	summary := map[string]any{"version": 1, "type": kind, "slug": slug, "file": file, "bytes": len(data), "sha256": fmt.Sprintf("%x", sha256.Sum256(data))}
	if extension == ".tsx" {
		err = checkContributionText(data, true)
		if localImport.Match(data) {
			summary["notice"] = "此文件引用本地模块。ZIP 只含当前文件和清单，请在合并请求中附上依赖或注明来源。"
		}
	} else {
		err = checkContributionDesign(kind, data, summary)
	}
	if err != nil {
		return nil, err
	}
	if command == "check" {
		return summary, nil
	}
	if out == "" {
		out = slug + ".zip"
	}
	if err = checkPath(out); err != nil {
		return nil, err
	}
	if filepath.Ext(out) != ".zip" || unsafeName.MatchString(filepath.Base(out)) {
		return nil, errors.New("expected a safe .zip path")
	}
	out, err = filepath.Abs(out)
	if err != nil {
		return nil, err
	}
	manifest, err := json.MarshalIndent(summary, "", "  ")
	if err != nil {
		return nil, err
	}
	if err = writeContribution(out, file, append(manifest, '\n'), data); err != nil {
		return nil, err
	}
	summary["out"] = out
	return summary, nil
}
