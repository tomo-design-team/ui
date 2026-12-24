// Command release builds the offline binaries and prints the site's download index.
// Run from cli/ after the registry and design archives have been generated.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

type target struct {
	OS   string `json:"os"`
	Arch string `json:"arch"`
}

type download struct {
	target
	Path   string `json:"path"`
	SHA256 string `json:"sha256"`
	Bytes  int    `json:"bytes"`
}

func binaryName(platform target) string {
	if platform.OS == "windows" {
		return "tomo-ui.exe"
	}
	return "tomo-ui"
}

const publicModule = "tomo.kenvoai.com/cli"

func build(platform target, dst string, flags []string) error {
	args := []string{"build", "-trimpath", "-buildvcs=false", "-ldflags=-s -w", "-o", dst}
	cmd := exec.Command("go", append(append(args, flags...), ".")...)
	cmd.Env = append(os.Environ(), "GOOS="+platform.OS, "GOARCH="+platform.Arch, "CGO_ENABLED=0")
	cmd.Stderr = os.Stderr
	return cmd.Run()
}

func bundle(platform target, src string) ([]byte, error) {
	data, err := os.ReadFile(src)
	if err != nil {
		return nil, err
	}
	var buffer bytes.Buffer
	writer := zip.NewWriter(&buffer)
	header := zip.FileHeader{Name: binaryName(platform), Method: zip.Deflate, Modified: time.Date(1980, 1, 1, 0, 0, 0, 0, time.UTC)}
	header.SetMode(0755)
	entry, err := writer.CreateHeader(&header)
	if err != nil {
		return nil, err
	}
	if _, err = entry.Write(data); err != nil {
		return nil, err
	}
	if err = writer.Close(); err != nil {
		return nil, err
	}
	return buffer.Bytes(), nil
}

func release() error {
	out := filepath.Join("..", ".artifacts")
	if err := os.MkdirAll(filepath.Join(out, "cli"), 0755); err != nil {
		return err
	}
	public := os.Getenv("TOMO_UI_PUBLIC") == "1"
	files := []string{"catalog.json.gz", "brand.json.gz", "workbench.tomo.gz"}
	if !public {
		files = append(files, "workbench.cape.gz")
	}
	for _, file := range files {
		if _, err := os.Stat(filepath.Join("assets", file)); err != nil {
			return err
		}
	}
	tmp, err := os.MkdirTemp("", "tomo-ui-release-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)
	var flags []string
	if public {
		// -trimpath alone leaves the private module path in Go build info.
		// Use a temporary module file, never edit the developer's go.mod.
		modfile := filepath.Join(tmp, "public.mod")
		module, err := exec.Command("go", "mod", "edit", "-print", "-module="+publicModule).Output()
		if err != nil {
			return err
		}
		if err := os.WriteFile(modfile, module, 0600); err != nil {
			return err
		}
		flags = []string{"-tags=tomo_public", "-modfile=" + modfile}
	}
	host := target{runtime.GOOS, runtime.GOARCH}
	local := filepath.Join(out, binaryName(host))
	if err = build(host, local, flags); err != nil {
		return err
	}
	var downloads []download
	for _, platform := range []target{{"darwin", "arm64"}, {"darwin", "amd64"}, {"linux", "amd64"}, {"linux", "arm64"}, {"windows", "amd64"}} {
		src := local
		if platform != host {
			src = filepath.Join(tmp, binaryName(platform))
			if err := build(platform, src, flags); err != nil {
				return err
			}
		}
		data, err := bundle(platform, src)
		if err != nil {
			return err
		}
		digest := fmt.Sprintf("%x", sha256.Sum256(data))
		name := fmt.Sprintf("cli/tomo-ui-%s-%s-%s.zip", platform.OS, platform.Arch, digest[:16])
		if err := os.WriteFile(filepath.Join(out, name), data, 0644); err != nil {
			return err
		}
		fmt.Fprintln(os.Stderr, name, len(data), "bytes")
		downloads = append(downloads, download{platform, name, digest, len(data)})
	}
	return json.NewEncoder(os.Stdout).Encode(downloads)
}

func main() {
	if err := release(); err != nil {
		log.Fatal(err)
	}
}
