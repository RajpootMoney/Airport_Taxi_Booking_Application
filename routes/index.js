import express from 'express';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// Read all route files dynamically from /routes/api
const routePath = path.resolve('routes/api');
fs.readdirSync(routePath).forEach((file) => {
  if (file.endsWith('.js')) {
    import(`./api/${file}`).then((module) => {
      const route = `/api/${file.split('.')[0]}`;
      console.log(`Loading route: ${route}`);
      router.use(route, module.default);
    });
  }
});

export default router;
