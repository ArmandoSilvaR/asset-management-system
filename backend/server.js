import app from './src/app.js';
import { runAutomaticChecks } from './src/services/notification.service.js';

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  
  // Run notification alert checks at startup
  console.log('Running automatic notification checks at startup...');
  runAutomaticChecks().catch((err) => {
    console.error('Failed to run notification checks at startup:', err);
  });

  // Run alert checks every hour
  const HOUR_MS = 60 * 60 * 1000;
  setInterval(() => {
    console.log('Running scheduled automatic notification checks...');
    runAutomaticChecks().catch((err) => {
      console.error('Failed to run scheduled notification checks:', err);
    });
  }, HOUR_MS);
});

