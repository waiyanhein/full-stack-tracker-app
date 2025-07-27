# ---------- Build stage ----------
    FROM node:20 AS builder

    WORKDIR /app
    
    
    COPY . .

    COPY package.json package-lock.json ./
    RUN npm install

    RUN npm run build
    
    # ---------- Production stage ----------
    FROM node:20-alpine AS production
    
    WORKDIR /app
    
    COPY package.json package-lock.json ./
    
    # Skip lifecycle scripts like "prepare"
    ENV NODE_ENV=production
    ENV NPM_CONFIG_IGNORE_SCRIPTS=true
    
    RUN npm install --omit=dev
    
    COPY --from=builder /app/dist ./dist
    
    EXPOSE 3000
    
    # @TODO - use PM2 to run the server in production.
    CMD ["node", "dist/server.js"]
    