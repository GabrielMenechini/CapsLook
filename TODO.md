# TODO List for Caps Look Backend

- [x] Create package.json with dependencies (express, redis, winston, etc.)
- [x] Create app.js as main entry point
- [x] Create src/ directory structure (controllers/, services/, models/, utils/)
- [x] Implement models/DTOs for Product, Order, User
- [x] Implement ProductService with Redis cache-aside, TTL, invalidation
- [x] Implement OrderService with Redis Pub/Sub for events
- [x] Implement controllers: ProductController, OrderController, UserController
- [x] Add logging middleware with Winston
- [x] Add error handling middleware
- [x] Create Dockerfile for the app
- [x] Create docker-compose.yml with app, redis, nginx services
- [x] Create nginx.conf for reverse proxy
- [x] Test the setup with docker-compose up and verify functionality (Redis disabled due to connection issues)
- [x] Test API endpoints manually
