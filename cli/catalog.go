package main

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
)

// Item is the registry index entry enriched by the offline build. Several items
// can use the same source file, so only the relative names live here.
type Item struct {
	Name                 string         `json:"name"`
	Title                string         `json:"title"`
	Description          string         `json:"description"`
	Files                []string       `json:"files"`
	Dependencies         []string       `json:"dependencies"`
	DevDependencies      []string       `json:"devDependencies"`
	RegistryDependencies []string       `json:"registryDependencies"`
	SourceInfo           map[string]any `json:"sourceInfo"`
	Meta                 struct {
		Slug        string         `json:"slug"`
		Kind        string         `json:"kind"`
		Category    string         `json:"category"`
		Keywords    []string       `json:"keywords"`
		Looks       []string       `json:"looks"`
		DefaultSize map[string]int `json:"defaultSize"`
	} `json:"x-tomo"`
}

var catalogSlug = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)
var catalogPart = regexp.MustCompile(`^[\pL\pN_@-][\pL\pN_@. -]*$`)
var catalogDevice = regexp.MustCompile(`(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)`)

func catalogKind(kind string) bool {
	return kind == "component" || kind == "block" || kind == "template" || kind == "brand"
}

func (item Item) summary() map[string]any {
	title := item.Title
	if title == "" {
		title = item.Name
	}
	return map[string]any{
		"slug": item.Name, "kind": item.Meta.Kind, "title": title,
		"category": item.Meta.Category, "description": item.Description,
		"version": item.SourceInfo["version"], "updatedAt": item.SourceInfo["updatedAt"], "revision": item.SourceInfo["revision"],
	}
}

func catalog(src fs.FS, command string, args []string, kind, out string, items []Item, files map[string]string) (any, error) {
	browse := command == "list" || command == "search"
	if !browse && command != "show" && command != "add" {
		return nil, fmt.Errorf("unknown command: %s", command)
	}
	if kind != "" && (!browse || !catalogKind(kind)) {
		return nil, fmt.Errorf("expected --kind component|block|template|brand on list or search")
	}
	if out != "" && command != "add" {
		return nil, fmt.Errorf("--out requires add")
	}
	terms := strings.Fields(strings.ToLower(strings.Join(args, " ")))
	if command == "list" && len(args) > 0 {
		return nil, fmt.Errorf("list takes no positional arguments")
	}
	if command == "search" && len(terms) == 0 {
		return nil, fmt.Errorf("expected search <query>")
	}
	if !browse && (len(args) != 1 || args[0] == "") {
		return nil, fmt.Errorf("expected %s <slug>", command)
	}

	index := make(map[string]Item, len(items))
	results := make([]map[string]any, 0)
	for _, item := range items {
		if item.Name == "" {
			item.Name = item.Meta.Slug
		}
		if !catalogSlug.MatchString(item.Name) || !catalogKind(item.Meta.Kind) || (item.Meta.Slug != "" && item.Name != item.Meta.Slug) {
			return nil, fmt.Errorf("invalid registry entry: %q", item.Name)
		}
		if _, exists := index[item.Name]; exists {
			return nil, fmt.Errorf("duplicate registry slug: %s", item.Name)
		}
		index[item.Name] = item
		if !browse || (kind != "" && item.Meta.Kind != kind) {
			continue
		}
		summary := item.summary()
		if len(terms) > 0 {
			fields := slices.Clone(item.Meta.Keywords)
			if item.Meta.Kind == "brand" {
				for _, file := range item.Files {
					if strings.HasPrefix(file, "assets/") {
						fields = append(fields, file)
					}
				}
			}
			for _, value := range summary {
				if field, ok := value.(string); ok {
					fields = append(fields, field)
				}
			}
			text := strings.ToLower(strings.Join(fields, " "))
			if slices.ContainsFunc(terms, func(word string) bool { return !strings.Contains(text, word) }) {
				continue
			}
		}
		results = append(results, summary)
	}
	if browse {
		return map[string]any{"count": len(results), "items": results}, nil
	}
	item, ok := index[args[0]]
	if !ok {
		return nil, fmt.Errorf("unknown registry slug: %s", args[0])
	}
	if item.Meta.Kind == "brand" {
		var err error
		files, err = brandFiles(src, item.Files, files)
		if err != nil {
			return nil, err
		}
	}
	if err := checkCatalogFiles(item.Files, files); err != nil {
		return nil, err
	}
	result := item.summary()
	result["files"] = item.Files
	result["dependencies"] = append([]string{}, item.Dependencies...)
	result["devDependencies"] = append([]string{}, item.DevDependencies...)
	result["registryDependencies"] = append([]string{}, item.RegistryDependencies...)
	if command == "show" {
		result["keywords"] = item.Meta.Keywords
		result["looks"] = item.Meta.Looks
		result["defaultSize"] = item.Meta.DefaultSize
		return result, nil
	}
	if out == "" {
		out = item.Name
	}
	if err := checkPath(out); err != nil {
		return nil, err
	}
	dir, err := filepath.Abs(out)
	if err != nil {
		return nil, err
	}
	if err := writeCatalogFiles(dir, item.Files, files); err != nil {
		return nil, err
	}
	result["out"] = dir
	return result, nil
}

// Only show/add on a brand item need the image archive. Keep the selected
// files in the same byte-preserving map used by the ordinary catalog writer.
func brandFiles(src fs.FS, names []string, sources map[string]string) (map[string]string, error) {
	data, err := readAsset(src, "brand.json")
	if err != nil {
		return nil, err
	}
	var images map[string][]byte
	if err := json.Unmarshal(data, &images); err != nil {
		return nil, fmt.Errorf("invalid brand archive: %w", err)
	}
	files := make(map[string]string, len(names))
	for _, name := range names {
		source, text := sources[name]
		if strings.HasPrefix(name, "assets/") {
			if text || len(images[name]) == 0 || (path.Ext(name) != ".webp" && path.Ext(name) != ".svg") {
				return nil, fmt.Errorf("missing or invalid brand image: %s", name)
			}
			files[name] = string(images[name])
		} else if text {
			files[name] = source
		}
	}
	return files, nil
}

// Check every path and its source before making the output directory. Reject
// case aliases, file/directory collisions, dotfiles and Windows device names.
func checkCatalogFiles(names []string, files map[string]string) error {
	if len(names) == 0 {
		return fmt.Errorf("missing registry files")
	}
	seen := map[string]bool{}
	for _, name := range names {
		for _, part := range strings.Split(name, "/") {
			if !catalogPart.MatchString(part) || strings.TrimRight(part, ". ") != part || catalogDevice.MatchString(part) {
				return fmt.Errorf("unsafe registry path: %q", name)
			}
		}
		key := strings.ToLower(name)
		if seen[key] {
			return fmt.Errorf("duplicate registry path: %s", name)
		}
		seen[key] = true
		if _, ok := files[name]; !ok {
			return fmt.Errorf("missing source: %s", name)
		}
	}
	for name := range seen {
		for dir := path.Dir(name); dir != "."; dir = path.Dir(dir) {
			if seen[dir] {
				return fmt.Errorf("conflicting registry paths: %s", dir)
			}
		}
	}
	return nil
}

func writeCatalogFiles(dir string, names []string, files map[string]string) error {
	if err := os.Mkdir(dir, 0700); err != nil {
		return err
	}
	root, err := os.OpenRoot(dir)
	if err != nil {
		return err
	}
	defer root.Close()
	created := map[string]bool{}
	for _, name := range names {
		parent := ""
		parts := strings.Split(name, "/")
		for _, part := range parts[:len(parts)-1] {
			parent = filepath.Join(parent, part)
			if !created[parent] {
				if err := root.Mkdir(parent, 0700); err != nil {
					return err
				}
				created[parent] = true
			}
		}
		file, err := root.OpenFile(filepath.FromSlash(name), os.O_CREATE|os.O_WRONLY|os.O_EXCL, 0644)
		if err != nil {
			return err
		}
		_, writeErr := file.WriteString(files[name])
		closeErr := file.Close()
		if writeErr != nil {
			return writeErr
		}
		if closeErr != nil {
			return closeErr
		}
	}
	return nil
}
