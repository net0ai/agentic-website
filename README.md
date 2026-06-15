# agentic-website

Standalone repository for the **[agentic.ae](https://agentic.ae)** brand surface — the “Coming Soon” landing page with an early-access waitlist form.

This repo is **fully independent** from [moei-ai-office](https://github.com/net0ai/moei-ai-office). All HTML, assets, Docker, Helm, and CI live here. The platform monorepo only hosts the Brain API that receives waitlist submissions.

## Stack

| Layer | What |
| ----- | ---- |
| Source | Plain HTML / CSS / JS in this repo |
| Runtime | `nginxinc/nginx-unprivileged:1.27-alpine` |
| Registry | `dxb.ocir.io/axk5xnnluo5q/agentic-website` |
| Cluster | OKE `agentic-website` namespace (`me-dubai-1`) |
| Ingress | `agentic.ae` + `www.agentic.ae` → nginx ingress (DigiCert `*.agentic.ae`) |
| Waitlist API | Same-origin `POST /api/edge/marketing-interest` → MOEI Brain in-cluster |

## Local preview

```bash
docker build -t agentic-website:local .
docker run --rm -p 8080:8080 agentic-website:local
open http://localhost:8080
```

Form submission needs Brain reachable (in-cluster proxy, or set `window.AGENTIC_INTEREST_ENDPOINT`).

## Deploy (CI)

Push to `main` → GitHub Actions builds the image, pushes to OCIR, and `helm upgrade`s the release.

### Required GitHub secrets

| Secret | Purpose |
| ------ | ------- |
| `OCIR_USERNAME` | OCIR login (tenancy namespace/username) |
| `OCIR_AUTH_TOKEN` | OCI auth token |
| `DEPLOY_KUBECONFIG_B64` | Base64 kubeconfig for the deploy ServiceAccount |
| `OCIR_DOCKERCONFIG_B64` | *(optional)* `dockerconfigjson` for `ocir-credentials` secret |

These are cluster deploy credentials (shared OKE/OCIR tenancy), not application source coupling.

## One-time OCI bootstrap

```bash
./scripts/bootstrap-oci.sh
helm upgrade --install agentic-website ./helm \
  --namespace agentic-website \
  --set image.tag=latest \
  --wait
```

Point **`agentic.ae`** and **`www.agentic.ae`** at the OCI ingress load balancer IP. Do **not** redirect apex to `moei.agentic.ae`.

## DNS

| Host | Target |
| ---- | ------ |
| `agentic.ae` | OCI LB IP (e.g. `145.241.122.107`) |
| `www.agentic.ae` | same |
| `moei.agentic.ae` | same LB, different Ingress (tenant app) |

## Platform integration (read-only)

Waitlist rows land in Postgres via MOEI Brain:

- API: `POST /api/edge/marketing-interest` (public route on Brain)
- Table: `public.marketing_leads`

Brain/Kong changes ship from **moei-ai-office**; everything user-visible on agentic.ae ships from **this repo**.
