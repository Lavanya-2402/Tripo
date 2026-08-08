import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: [
            { find: "@", replacement: path.resolve(__dirname, "./src") }
        ],
    },
    server: {
        host: true,
        port: 5173,
        strictPort: false,
        open: false,
        proxy: {
            '/api': {
                target: 'http://localhost:8000',
                changeOrigin: true,
                ws: true,
            }
        },
        watch: {
            usePolling: true,
            interval: 100,
        },
        hmr: {
            overlay: true,
        }
    },
})