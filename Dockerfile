# Use an official Node.js runtime as the base image
FROM node:18-alpine

# Install kubectl. Pinned to the cluster's version (k3s v1.36.2) so a rebuild does not
# silently pick up whatever "stable" is that day.
ARG KUBECTL_VERSION=v1.36.2
RUN apk add --no-cache curl && \
    curl -fLO "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl" && \
    install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl && \
    rm kubectl

# Set the working directory
WORKDIR /usr/src/app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm install --production

# Copy the rest of the application code
COPY ./src ./src

# Set environment variables
ARG GITHUB_SECRET
ARG PORT
ENV GITHUB_SECRET=$GITHUB_SECRET
ENV PORT=$PORT

# Expose the port the application runs on
EXPOSE $PORT

# Copy the entrypoint script
COPY entrypoint.sh /usr/src/app/entrypoint.sh
RUN chmod +x /usr/src/app/entrypoint.sh

# Start the application
CMD ["/usr/src/app/entrypoint.sh"]