# The website at denofy.com. Build it in the folder above: docker build -f website/Dockerfile .
FROM node:22-alpine
WORKDIR /app
COPY package.json LICENSE ./
COPY website ./website
COPY public ./public
COPY docs/images ./docs/images
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--disable-warning=ExperimentalWarning", "website/server.ts"]
