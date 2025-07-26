# ---------- Build stage ----------
    FROM node:20 AS builder

    WORKDIR /app
    
    COPY package.json package-lock.json ./
    COPY tsconfig*.json ./
    COPY vite.config.ts .
    COPY index.html .  
    COPY .env.production .env.production
    COPY src/ ./src/
    COPY public/ ./public/
    
    RUN npm install
    RUN npm run build  # runs "vite build"

    # ---------- Serve stage ----------
    FROM node:20-alpine AS production
    
    WORKDIR /app
    
    # Install a static file server
    RUN npm install -g serve
    
    # Copy only the built static files from the builder
    COPY --from=builder /app/dist ./dist
    
    EXPOSE 3001
    
    CMD ["serve", "-s", "dist", "-l", "3001"]
    