# agentic-website

Static marketing site for **[agentic.ae](https://agentic.ae)** — the “Coming Soon” landing page with an early-access waitlist form.

Hosted on **OCI Kubernetes (OKE)** in Dubai (`me-dubai-1`), not AWS CloudFront. The site is a tiny nginx container; lead capture posts to the MOEI Brain API in-cluster.

## Stack

| Layer | What |
| ----- | ---- |
| Source | Plain HTML / CSS / JS in this repo |
| Runtime | `nginxinc/nginx-unprivileged:1.27-alpine` |
| Registry | `dxb.ocir.io/axk5xnnluo5q/agentic-website` |
| Cluster | OKE `agentic-website` namespace |
| Ingress | `agentic.ae` + `www.agentic.ae` → nginx ingress (DigiCert `*.agentic.ae`) |
| Waitlist API | `POST /api/edge/marketing-interest` → Brain (`tenant-moei`) |

## Local preview

```bash
docker build -t agentic-website:local .
docker run --rm -p 8080:8080 agentic-website:local
open http://localhost:8080
```

Form submission requires the in-cluster Brain proxy (or point `AGENTIC_INTEREST_ENDPOINT` at a reachable Brain URL).

## Deploy (CI)

Push to `main` → GitHub Actions builds the image, pushes to OCIR, and `helm upgrade`s the release.

### Required GitHub secrets

| Secret | Purpose |
| ------ | ------- |
| `OCIR_USERNAME` | OCIR login (tenancy namespace/username) |
| `OCIR_AUTH_TOKEN` | OCI auth token |
| `DEPLOY_KUBECONFIG_B64` | Base64 kubeconfig for the deploy ServiceAccount |
| `OCIR_DOCKERCONFIG_B64` | *(optional)* `dockerconfigjson` for `ocir-credentials` secret |

Copy these from the `moei-ai-office` repo’s `production` environment — same cluster, same OCIR tenancy.

## One-time OCI bootstrap

```bash
./scripts/bootstrap-oci.sh
helm upgrade --install agentic-website ./helm \
  --namespace agentic-website \
  --set image.tag=latest \
  --wait
```

Ensure Route 53 (or your DNS) points **`agentic.ae`** and **`www.agentic.ae`** at the OCI ingress load balancer IP — **not** at CloudFront and **not** at a redirect Ingress to `moei.agentic.ae`.

## DNS

| Host | Target |
| ---- | ------ |
| `agentic.ae` | OCI LB IP (e.g. `145.241.122.107`) |
| `www.agentic.ae` | same |
| `moei.agentic.ae` | same LB, different Ingress (tenant app) |

The apex is the **brand/marketing** surface. Tenant apps live at `<slug>.agentic.ae`.

## Related

- Lead capture handler: `moei-ai-office` → `services/brain/src/routes/edge/marketing-interest.ts`
- Legacy AWS setup (archived): `moei-ai-office/legacy/infra-marketing-aws/`
