#!/usr/bin/env bash
# One-time bootstrap: namespace, TLS secret copy, OCIR pull secret, DNS hint.
set -euo pipefail

NAMESPACE="${NAMESPACE:-agentic-website}"
TLS_SOURCE_NS="${TLS_SOURCE_NS:-ingress-nginx}"
TLS_SOURCE_SECRET="${TLS_SOURCE_SECRET:-default-tls}"
ROUTE53_ZONE_ID="${ROUTE53_ZONE_ID:-Z07948948XSF2JPJQEY3}"
INGRESS_IP="${INGRESS_IP:-145.241.122.107}"

echo "==> Namespace ${NAMESPACE}"
kubectl create namespace "${NAMESPACE}" --dry-run=client -o yaml | kubectl apply -f -

echo "==> TLS secret agentic-ae-tls (from ${TLS_SOURCE_NS}/${TLS_SOURCE_SECRET})"
kubectl get secret "${TLS_SOURCE_SECRET}" -n "${TLS_SOURCE_NS}" -o yaml \
  | sed "s/namespace: ${TLS_SOURCE_NS}/namespace: ${NAMESPACE}/" \
  | sed 's/name: default-tls/name: agentic-ae-tls/' \
  | kubectl apply -f -

echo "==> OCIR pull secret (copy from tenant-moei if missing)"
if ! kubectl get secret ocir-credentials -n "${NAMESPACE}" >/dev/null 2>&1; then
  kubectl get secret ocir-credentials -n tenant-moei -o yaml \
    | sed "s/namespace: tenant-moei/namespace: ${NAMESPACE}/" \
    | kubectl apply -f -
fi

cat <<EOF

Bootstrap complete. Next steps:

1. Build + deploy (local smoke):
     docker build -t agentic-website:local .
     # or push to OCIR and helm upgrade (see README)

2. Point DNS apex + www at the OCI ingress LB (if not already):
     agentic.ae      A  ${INGRESS_IP}
     www.agentic.ae  A  ${INGRESS_IP}

   Route 53 example (replace CloudFront alias):
     aws route53 change-resource-record-sets --hosted-zone-id ${ROUTE53_ZONE_ID} ...

3. GitHub repo secrets (same as moei-ai-office deploy):
     OCIR_USERNAME, OCIR_AUTH_TOKEN, DEPLOY_KUBECONFIG_B64
     optional: OCIR_DOCKERCONFIG_B64 (dockerconfigjson for ocir-credentials)

EOF
