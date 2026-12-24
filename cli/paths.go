package main

import (
	"errors"
	"path/filepath"
	"strings"
	"unicode"
)

// checkPath is for a user-supplied local path. Archive entries must also be relative.
func checkPath(path string) error {
	if strings.TrimSpace(path) == "" || strings.IndexFunc(path, unicode.IsControl) >= 0 {
		return errors.New("invalid path")
	}
	plain := strings.ReplaceAll(path, "\\", "/")
	if strings.HasPrefix(plain, "//") || strings.Contains(strings.TrimPrefix(plain, filepath.VolumeName(path)), ":") {
		return errors.New("expected local file path")
	}
	for _, part := range strings.Split(plain, "/") {
		if part == ".." || strings.EqualFold(strings.TrimRight(part, ". "), ".git") {
			return errors.New("unsafe file path")
		}
	}
	return nil
}
