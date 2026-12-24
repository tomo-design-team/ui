#!/usr/bin/env node
import { startStdioServer } from '../dist/server.js'

await startStdioServer(process.argv[2])
