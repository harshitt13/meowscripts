# MeowScript

MeowScript is a small scripting language where `meow()` prints, `catnap()` pauses, and `scratch` handles errors. Try it in the [browser playground](https://meowscript.harshitt13.in/).

```
~ purr purr Check who's home.
cats = 3
i = 1
while (i <= cats) {
  meow("Cat " + i + " is here.")
  i = i + 1
}
```

```text
Cat 1 is here.
Cat 2 is here.
Cat 3 is here.
```

## Syntax

| Syntax | What it does |
| --- | --- |
| `~ purr purr ...` | Starts a comment line |
| `meow("hello")` | Prints a value |
| `bowls = 2` | Assigns a variable |
| `if (bowls > 0) { ... }` | Runs a block when the condition is true |
| `while (i < 3) { ... }` | Repeats a block while the condition is true |
| `catnap(2)` | Pauses for two seconds, up to a maximum of three |
| `purr()` | Prints a purr message |
| `try { ... } scratch { ... }` | Runs the scratch block if the try block raises an error |

The playground includes an editable example for each entry.

## Run locally

Start the API from the repository root.

```sh
cd Backend
npm ci
node server.js
```

Create `Frontend/.env.local` with the local API address.

```dotenv
VITE_API_URL=http://localhost:3001
```

Start the playground from the repository root in a second terminal.

```sh
cd Frontend
npm ci
npm run dev
```

Open the URL Vite prints. The frontend sends programs to `POST /run`, and the Express server passes each program to `Backend/interpreter.js`.

## Deployment

Set up `Frontend/` and `Backend/` as separate Vercel projects. Set `VITE_API_URL` on the frontend project to the deployed backend URL.

Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` on the backend project before deploying. Use the Upstash Redis REST URL and a token with write access. The backend uses Redis to enforce 15 runs per client per minute across instances. It returns HTTP 503 for run requests when the shared limiter is unavailable. Local development uses a process-local counter when neither variable is set.

## License

[MIT](LICENSE)
