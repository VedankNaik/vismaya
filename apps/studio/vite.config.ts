import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'

function revision() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return 'unknown'
  }
}

export default defineConfig({ define: { __SCENE_REVISION__: JSON.stringify(revision()) } })
