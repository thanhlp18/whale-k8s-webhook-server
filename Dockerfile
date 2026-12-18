# Node 22 LTS (Node 18 is end-of-life since 2025-04).
FROM node:22-alpine

# Install kubectl. Pinned to the cluster's version (k3s v1.36.2) so a rebuild does not
# silently pick up whatever "stable" is that day.
ARG KUBECTL_VERSION=v1.36.2
RUN apk add --no-cache curl && \
    curl -fLO "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl" && \
    curl -fLO "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl.sha256" && \
    echo "$(cat kubectl.sha256)  kubectl" | sha256sum -c - && \
    install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl && \
    rm kubectl kubectl.sha256

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY ./src ./src
COPY entrypoint.sh /usr/src/app/entrypoint.sh
RUN chmod 0755 /usr/src/app/entrypoint.sh

# No secrets in the image: WEBHOOK_SECRET (and WEBHOOK_SECRET_OLD during a rotation)
# come from the github-webhook-secret Secret at runtime.
ENV PORT=3000
EXPOSE 3000

USER node

CMD ["/usr/src/app/entrypoint.sh"]
