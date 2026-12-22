import { createApp } from './app.js';
import { createDatabase } from './db.js';
import { PORT, loadBackendEnv } from './env.js';

loadBackendEnv();
const database = createDatabase();
const app = createApp(database);

app.listen(PORT, () => {
  console.log(
    `[Túi Mù 3D API] Đang chạy tại http://localhost:${PORT} (storage: ${database.storageMode})`
  );
});

