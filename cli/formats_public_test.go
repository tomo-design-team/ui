//go:build tomo_public

package main

import (
	"io/fs"
	"strings"
	"testing"
	"testing/fstest"
)

func TestPublicCLIOnlyShipsTomo(t *testing.T) {
	t.Chdir(t.TempDir())
	files, err := fs.Glob(assets, "assets/*")
	if err != nil || strings.Join(files, " ") != "assets/brand.json.gz assets/catalog.json.gz assets/workbench.tomo.gz" {
		t.Fatalf("unexpected public embedded files %v: %v", files, err)
	}
	// Even a valid legacy archive supplied by a caller must be rejected.
	data := contributionFixture(t, "cape", nil)
	src := fstest.MapFS{"assets/workbench.cape.gz": cliGzip(t, data)}
	putContribution(t, "legacy.cape", data)
	if help := cliSuccess(t, src, "--help"); !strings.Contains(help, "--format tomo]") || strings.Contains(help, "cape") {
		t.Fatal(help)
	}
	for _, args := range [][]string{{"workbench", "--format=cape"}, {"check", "cape", "legacy.cape"}, {"pack", "cape", "legacy.cape"}} {
		if msg := cliError(t, src, args...); strings.Contains(msg, "cape") {
			t.Fatal(msg)
		}
	}
}
