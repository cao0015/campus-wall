# Vue 3 + Vite

This template should help get you started developing with Vue 3 in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Learn more about IDE Support for Vue in the [Vue Docs Scaling up Guide](https://vuejs.org/guide/scaling-up/tooling.html#ide-support).

## Run with Docker

With the backend running on the host at port 3000, run these commands from the repository root:

```sh
docker build -t campus-wall-admin ./admin
docker run --rm -p 8888:80 campus-wall-admin
```

Open [http://localhost:8888](http://localhost:8888). Nginx forwards `/api/`, `/uploads/`, and `/ws` to `http://host.docker.internal:3000`. On Linux Docker Engine, add `--add-host=host.docker.internal:host-gateway` before the image name.

If the backend runs on another port or in another container, set `ADMIN_BACKEND_URL` to its HTTP origin (without a trailing slash or `/api`) with `docker run -e`; for a container name, join the same Docker network using `--network`.
