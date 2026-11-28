import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CodeCollab API',
      version: '1.0.0',
      description: 'Collaborative Code Snippet Sharing & Review Platform REST API',
    },
    servers: [{ url: 'http://localhost:5000/api', description: 'Local Development Server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
