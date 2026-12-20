FROM node:24-alpine
WORKDIR /app
COPY public ./public
COPY server.mjs .
USER node
EXPOSE 8080
CMD ["node","server.mjs"]
