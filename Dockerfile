# Use official Node.js LTS (Long Term Support) image
FROM node:18-alpine

# Set working directory in container
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application files
COPY onem2m-client.js .

# Expose the notification server port
EXPOSE 9876

# Set environment variables (can be overridden in docker-compose)
ENV NODE_ENV=production
ENV SERVER_PORT=9876
ENV SERVER_IP=0.0.0.0

# Create a non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership of the app directory
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Run the application
CMD ["node", "onem2m-client.js"]
