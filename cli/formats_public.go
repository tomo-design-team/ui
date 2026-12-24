//go:build tomo_public

package main

import "embed"

const designFormats = "tomo"

// Only ship these three files, even when other formats or notes are present
// in the asset directory from a previous internal build.
//
//go:embed assets/catalog.json.gz assets/brand.json.gz assets/workbench.tomo.gz
var assets embed.FS
