# # Usa una imagen base oficial de Node (Alpine es más ligera)
# FROM node:20-alpine

# # Establece el directorio de trabajo dentro del contenedor
# WORKDIR /app

# # Copia el package.json y package-lock.json primero (para aprovechar la caché de Docker)
# COPY package*.json ./

# # Instala las dependencias
# RUN npm install

# # Copia el resto del código fuente
# COPY . .

# # Expone el puerto (3000 para CRA, 5173 para Vite)
# EXPOSE 3000

# # Comando para iniciar la aplicación en modo desarrollo
# #CMD ["npm", "start"]
# CMD ["npm", "run", "dev"]

# # Etapa 1: Construcción del frontend con Vite
# FROM node:18 AS builder

# WORKDIR /app
# COPY package*.json ./
# RUN npm install
# COPY . .
# CMD ["npm", "run", "dev"]

# # Etapa 2: Servir con Nginx
# FROM nginx:stable-alpine

# # Copia el archivo de configuración personalizado de Nginx
# COPY nginx.conf /etc/nginx/nginx.conf

# # Copia los archivos estáticos generados por Vite
# COPY --from=builder /app/dist /usr/share/nginx/html
# #COPY --from=builder /app/build /usr/share/nginx/html


# # Expone el puerto 80
# EXPOSE 80

# # Inicia Nginx
# CMD ["nginx", "-g", "daemon off;"]


# Dockerfile para DESARROLLO (Sin Nginx)
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]