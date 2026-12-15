import { loadDotEnv } from './dotenv';

// Side-effect module: import it FIRST in entrypoints so `.env` is in process.env before env() is read.
loadDotEnv();
