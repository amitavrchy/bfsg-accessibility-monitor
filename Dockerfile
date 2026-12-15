# One image for both API and worker. The Playwright base image ships Chromium + system deps,
# which the worker needs for scanning and both need for PDF rendering.
# Keep the tag in sync with the `playwright` version in package.json.
FROM mcr.microsoft.com/playwright:v1.66.0-noble AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM mcr.microsoft.com/playwright:v1.66.0-noble
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    REPORTS_DIR=/app/storage/reports
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY package.json ./
RUN mkdir -p /app/storage/reports && chown -R pwuser:pwuser /app/storage
USER pwuser
EXPOSE 3000
# Default: API. The worker overrides the command with `node dist/worker/index.js`.
CMD ["node", "dist/index.js"]
