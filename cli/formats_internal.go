//go:build !tomo_public

package main

import "embed"

const designFormats = "tomo|cape"

//go:embed assets
var assets embed.FS
