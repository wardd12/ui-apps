# Dev-server image: Vite with HMR, proxying /api to the gateway.
# For a production build, run `npm run build` and serve `dist/` behind nginx
# (see README → Production notes).
FROM node:20-slim

WORKDIR /app
COPY package.json ./
RUN npm install

COPY . .

ENV VITE_GATEWAY_URL=http://gateway:8080
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
