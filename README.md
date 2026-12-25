# k8homepage

Containerized homepage for the OCI k3s Kubernetes cluster (`https://k8s.karamjitbrar.com`), replacing the inline ConfigMap HTML deployment in `devops_tools/argocd-apps/home`.

## Architecture

- **Frontend:** Zero-dependency static HTML, CSS, and vanilla JS (`src/`).
- **Runtime:** Lightweight `nginx:alpine` serving static assets on port `80` with `/healthz` probe support (`nginx/default.conf`).
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) builds a multi-arch image (`linux/amd64`, `linux/arm64`) and pushes it to `ghcr.io/brar-karamjit/k8homepage:latest`.
- **GitOps:** Argo CD (`devops_tools/argocd-apps/home/deployment.yaml`) pulls the public GHCR image and deploys it to the `home` namespace.

## Local Preview

Open `src/index.html` directly or run a local container:

```bash
docker build -t k8homepage:local .
docker run --rm -p 8080:80 k8homepage:local
# Open http://localhost:8080
```

## First-Time GHCR Setup

After pushing this repository to `main` and letting the GitHub Actions workflow finish:

1. Open **GitHub → Packages → `k8homepage` → Package settings**.
2. Change package visibility to **Public** so the cluster can pull `ghcr.io/brar-karamjit/k8homepage:latest` without `imagePullSecrets`.
3. Push the updated `devops_tools/argocd-apps/home/deployment.yaml` so Argo CD syncs the new containerized deployment.
