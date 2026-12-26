# The website at denofy.com

It explains Denofy and links to the forum at [forum.denofy.com](https://forum.denofy.com). One small server without dependencies, in English and German. It uses the icon and font of the forum, and the pictures of the README. Pictures only for the website are in `images/`, each light and dark. They show the sample content of `npm run seed`. The forum doesn't need this folder.

```bash
node website/server.ts
```

The texts are in [texts.ts](texts.ts). These variables are optional:

| Variable | Purpose |
| --- | --- |
| `SITE_OPERATOR` | Name and address for the legal notice, lines separated by <code>&#124;</code> |
| `SITE_EMAIL` | Email address for the legal notice. Without both, there is no legal notice and no privacy page |
| `SITE_URL`, `FORUM_URL`, `DOCS_URL` | Other addresses than denofy.com, forum.denofy.com and docs.denofy.com |
| `PORT`, `HOST` | Where it listens, by default `127.0.0.1:8080` |

For Docker, build in the folder above: `docker build -f website/Dockerfile .`
