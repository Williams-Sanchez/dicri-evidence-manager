import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuración de Vite
export default defineConfig({
  plugins: [react()],
  build: {
    // Aquí definimos la carpeta de salida
    outDir: 'build',
    // Opcional: limpiar antes de construir
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    open: true,
  }
})
