const fastify = require('fastify')({ logger: true });
const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Register routes
fastify.register(require('./exports'), { pool });
fastify.register(require('./benchmark'), { pool });

const start = async () => {
  try {
    await fastify.listen({ port: process.env.PORT || 8080, host: '0.0.0.0' });
    console.log(`Server listening on ${fastify.server.address().port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
