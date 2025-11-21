# FROM node:20-alpine
# WORKDIR /app
# COPY package*.json ./
# RUN npm install --only=production
# COPY . .
# ENV NODE_ENV=production
# EXPOSE 3000
# CMD ["node", "./server.js"]

# Usa una imagen oficial de Node.js
FROM node:18

# Establece el directorio de trabajo
WORKDIR /app

# Copia los archivos de configuración
COPY package*.json ./

# Instala las dependencias
RUN npm install

# Copia el resto del código fuente
COPY . .

# Expone el puerto de la API
EXPOSE 3000

# Comando para iniciar el servidor
CMD ["node", "server.js"]
