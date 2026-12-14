// Copy index.html into each client route so direct links work on any static
// host, even without an SPA rewrite rule (and serve it as 404.html for the rest).
import { copyFileSync, mkdirSync } from 'node:fs'

const routes = ['lab', 'dashboard']
for (const r of routes) {
  mkdirSync(`dist/${r}`, { recursive: true })
  copyFileSync('dist/index.html', `dist/${r}/index.html`)
}
copyFileSync('dist/index.html', 'dist/404.html')
console.log(`spa-routes: ${routes.join(', ')} + 404.html`)
