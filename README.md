# denofy.com

The website of [Denofy](https://github.com/Denofy/Denofy), online at [denofy.com](https://denofy.com). It explains the software and links to the [forum](https://forum.denofy.com) and the [documentation](https://docs.denofy.com). One small server without dependencies, in English and German. Icon and font in `public/` are those of the forum. The pictures and recordings in `images/` show the sample content of `npm run seed` in the forum, each one in light and dark. Recordings are animated WebP files, which play like a GIF at a fraction of its size, and each has a still picture next to it.

The page can be read and used without JavaScript. [look.js](look.js) sets the chosen look before the page is drawn, [site.js](site.js) does the rest: the switch for light and dark with the ink of the forum, menus, and buttons to stop recordings.

```bash
npm start
```

The texts are in [texts.ts](texts.ts). These variables are optional:

| Variable | Purpose |
| --- | --- |
| `SITE_OPERATOR` | Name and address for the legal notice, lines separated by <code>&#124;</code> |
| `SITE_EMAIL` | Email address for the legal notice. Without both, there is no legal notice and no privacy page |
| `SITE_URL`, `FORUM_URL`, `DOCS_URL` | Other addresses than denofy.com, forum.denofy.com and docs.denofy.com |
| `PORT`, `HOST` | Where it listens, by default `127.0.0.1:8080` |

For Docker: `docker build -t denofy-website .`

Tests: `npm test`. With `CHECK_DOCS=1`, they also open every page of the documentation that the website links to.

## License

[MIT](LICENSE). The font Geist has its own license, see [public/Geist-OFL.txt](public/Geist-OFL.txt).
