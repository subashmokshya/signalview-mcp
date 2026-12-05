# Runs the stdio bridge. No dependencies to install; Node's built-in fetch is enough.
FROM node:22-alpine
WORKDIR /app
COPY package.json index.js ./
USER node
ENTRYPOINT ["node", "index.js"]
