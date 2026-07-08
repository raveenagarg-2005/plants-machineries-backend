import swaggerJsdoc from "swagger-jsdoc";
const version = "1.0.0"; // Replace with your actual version number

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Plants & Machineries API Documentation",
      version,
      description: "API documentation for Plants & Machineries Backend",
      contact: {
        name: "API Support",
        email: "support@plantsandmachineries.com",
      },
    },
    servers: [
      {
        url: "/api/v1",
        description: "Development server",
      },
      {
        url: "/api/v1/admin",
        description: "Admin Auth Server",
      },
      {
        url: "/api/v1/user",
        description: "User Auth Server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    tags: [
      {
        name: "Auth",
        description: "Authentication endpoints",
      },
      {
        name: "User",
        description: "User related endpoints",
      },
      {
        name: "Common",
        description: "Common endpoints",
      },
      { name: "Admin/Contact", description: "Admin > Contact form endpoints" },
    ],
  },
  apis: [
    "./src/routes/**/*.ts",
    "./src/models/**/*.ts",
    "./src/controllers/**/*.ts",
  ],
};

export const specs = swaggerJsdoc(options);
