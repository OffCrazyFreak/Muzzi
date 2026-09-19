import axios from "axios";

// Same origin. next.config.ts rewrites /api to the pipeline backend, so the
// port it runs on is a server-side setting and never reaches the bundle.
const apiClient = axios.create({ baseURL: "", timeout: 180_000 });

export default apiClient;
