# The website at denofy.com: docker build -t denofy-website .
FROM node:22-alpine
WORKDIR /app
COPY package.json LICENSE server.ts texts.ts site.css look.js site.js ./
COPY images ./images
COPY public ./public
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--disable-warning=ExperimentalWarning", "server.ts"]
