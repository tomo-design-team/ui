package main

import (
	"bytes"
	"compress/gzip"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"text/tabwriter"
)

const cliHelp = `Tomo UI · 离线命令行工具

浏览和导出源码、素材
  tomo-ui list [--kind component|block|template|brand]
  tomo-ui search <关键词> [--kind component|block|template|brand]
  tomo-ui show <slug>
  tomo-ui add <slug> [--out <新目录>]

导出设计稿和检查投稿
  tomo-ui workbench [--format ` + designFormats + `] [--out <文件>]
  tomo-ui check <component|block|template|` + designFormats + `> <文件> [--name <slug>]
  tomo-ui pack <component|block|template|` + designFormats + `> <文件> [--name <slug>] [--out <文件.zip>]

示例
  tomo-ui list --kind brand
  tomo-ui show tomo-assistant
  tomo-ui add tomo-brand
  tomo-ui add tomo-friends --out ./my-friends
  tomo-ui search 审批 --kind block
  tomo-ui show button --json
  tomo-ui add button --out ./my-button
  tomo-ui workbench --out 工作台.tomo
  tomo-ui pack component Button.tsx --name my-button

add 复制源码及配套素材并列出依赖，默认新建与 slug 同名的目录。
brand 品牌包只支持查看与导出。check 和 pack 仅接收单份 TSX 或设计稿。
workbench 默认导出 Tomo-Workbench.tomo。pack 在本机生成待审 ZIP。
pack 只打包单个文件和清单。修改共享文件时，请用 --name 指定对应条目的 slug。
输出目标须为新文件或新目录。所有命令均离线运行。
使用 --json 输出机器可读结果，--version 查看版本，--help 查看帮助。`

// Allow options on either side of positional arguments. Validate against each
// command before loading assets or opening files.
var cliOptions = map[string][]string{
	"list": {"--kind"}, "search": {"--kind"}, "show": {}, "add": {"--out"},
	"check": {"--name"}, "pack": {"--name", "--out"}, "workbench": {"--format", "--out"},
	"help": {}, "-h": {}, "--help": {}, "-v": {}, "--version": {},
}

func parseCLI(args []string) (string, []string, map[string]string, error) {
	opts := make(map[string]string)
	var words []string
	for i := 0; i < len(args); i++ {
		arg := args[i]
		if !strings.HasPrefix(arg, "-") || len(words) == 0 && (arg == "--help" || arg == "-h" || arg == "--version" || arg == "-v") {
			words = append(words, arg)
			continue
		}
		key, value, inline := strings.Cut(arg, "=")
		if _, exists := opts[key]; exists {
			return "", nil, nil, fmt.Errorf("选项重复 %s", key)
		}
		switch key {
		case "--json":
			if inline {
				return "", nil, nil, errors.New("--json 不接受参数")
			}
		case "--kind", "--name", "--out", "--format":
			if !inline {
				i++
				if i < len(args) && !strings.HasPrefix(args[i], "-") {
					value = args[i]
				}
			}
			if strings.TrimSpace(value) == "" {
				return "", nil, nil, fmt.Errorf("选项 %s 缺少值", key)
			}
		default:
			return "", nil, nil, fmt.Errorf("未知选项 %s", key)
		}
		opts[key] = value
	}
	if len(words) == 0 {
		words = []string{"help"}
	}
	command := words[0]
	allowed, ok := cliOptions[command]
	if !ok {
		return "", nil, nil, fmt.Errorf("未知命令 %q，请使用 tomo-ui --help", command)
	}
	for key := range opts {
		if key != "--json" && !slices.Contains(allowed, key) {
			return "", nil, nil, fmt.Errorf("%s 不支持选项 %s", command, key)
		}
	}
	return command, words[1:], opts, nil
}

func readAsset(src fs.FS, name string) ([]byte, error) {
	data, err := fs.ReadFile(src, "assets/"+name+".gz")
	if err != nil {
		return nil, fmt.Errorf("无法读取 %s（%w），请在仓库根目录先运行 pnpm build:cli", name, err)
	}
	r, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	defer r.Close()
	return io.ReadAll(r)
}

func supportedDesign(format string) bool {
	return slices.Contains(strings.Split(designFormats, "|"), format)
}

func exportWorkbench(src fs.FS, format, out string) (any, error) {
	if format == "" {
		format = "tomo"
	}
	if !supportedDesign(format) {
		return nil, errors.New("--format 仅支持 " + strings.ReplaceAll(designFormats, "|", " 或 "))
	}
	if out == "" {
		out = "Tomo-Workbench." + format
	}
	if err := checkPath(out); err != nil {
		return nil, err
	}
	if filepath.Ext(out) != "."+format || unsafeName.MatchString(filepath.Base(out)) {
		return nil, fmt.Errorf("请使用安全的 .%s 文件名", format)
	}
	out, err := filepath.Abs(out)
	if err != nil {
		return nil, err
	}
	data, err := readAsset(src, "workbench."+format)
	if err != nil {
		return nil, err
	}
	summary := map[string]any{"out": out, "format": format}
	// Read the embedded archive's own manifest and frame count, retaining its exact bytes.
	if err := checkContributionDesign(format, data, summary); err != nil {
		return nil, fmt.Errorf("工作台归档校验失败（%w）", err)
	}
	file, err := os.OpenFile(out, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return nil, err
	}
	_, writeErr := file.Write(data)
	if err := errors.Join(writeErr, file.Close()); err != nil {
		os.Remove(out)
		return nil, err
	}
	return summary, nil
}

func executeCLI(args []string, src fs.FS) (any, error) {
	command, words, opts, err := parseCLI(args)
	if err != nil {
		return nil, err
	}
	switch command {
	case "check", "pack":
		if len(words) != 2 {
			return nil, fmt.Errorf("用法 tomo-ui %s <类型> <文件>", command)
		}
		return contribution(command, words[0], words[1], opts["--name"], opts["--out"])
	case "help", "-h", "--help", "-v", "--version", "workbench":
		if len(words) != 0 {
			return nil, fmt.Errorf("%s 不接受位置参数", command)
		}
		if command == "workbench" {
			return exportWorkbench(src, opts["--format"], opts["--out"])
		}
		if command != "--version" && command != "-v" {
			return cliHelp, nil
		}
	}
	data, err := readAsset(src, "catalog.json")
	if err != nil {
		return nil, err
	}
	var index struct {
		Version string
		Items   []Item
		Files   map[string]string
	}
	if err := json.Unmarshal(data, &index); err != nil {
		return nil, err
	}
	if index.Version == "" || index.Items == nil || index.Files == nil {
		return nil, errors.New("目录数据不完整，请重新运行 pnpm build:cli")
	}
	if command == "--version" || command == "-v" {
		return index.Version, nil
	}
	return catalog(src, command, words, opts["--kind"], opts["--out"], index.Items, index.Files)
}

func writeCLIResult(out io.Writer, result any, machine bool) error {
	enc := json.NewEncoder(out)
	if machine {
		return enc.Encode(result)
	}
	if text, ok := result.(string); ok {
		_, err := fmt.Fprintln(out, text)
		return err
	}
	if object, ok := result.(map[string]any); ok {
		if rows, ok := object["items"].([]map[string]any); ok {
			table := tabwriter.NewWriter(out, 0, 4, 2, ' ', 0)
			for _, row := range rows {
				version := "—"
				if v, ok := row["version"].(string); ok && v != "" {
					version = "v" + v
				}
				fmt.Fprintf(table, "%v\t%v\t%s\t%v\n", row["kind"], row["slug"], version, row["description"])
			}
			fmt.Fprintf(table, "%d 项\n", len(rows))
			return table.Flush()
		}
	}
	enc.SetIndent("", "  ")
	return enc.Encode(result)
}

func runCLI(args []string, src fs.FS, stdout, stderr io.Writer) int {
	machine := slices.Contains(args, "--json")
	result, err := executeCLI(args, src)
	if err == nil {
		err = writeCLIResult(stdout, result, machine)
	}
	if err == nil {
		return 0
	}
	if machine {
		_ = json.NewEncoder(stderr).Encode(map[string]string{"error": err.Error()})
	} else {
		fmt.Fprintln(stderr, "Tomo UI ·", err)
	}
	return 1
}

func main() { os.Exit(runCLI(os.Args[1:], assets, os.Stdout, os.Stderr)) }
