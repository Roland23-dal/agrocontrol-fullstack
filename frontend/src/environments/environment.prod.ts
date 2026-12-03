/**
 * Entorno de PRODUCCION (ng build --configuration production) - Camino A (Vercel + Render + MySQL).
 *
 * apiUrl = URL publica de tu backend Spring Boot en Render + /api.
 *   1) Despliega el backend en Render y copia su URL, p. ej. https://agrocontrol-backend.onrender.com
 *   2) Sustituye el placeholder REEMPLAZA-POR-TU-BACKEND por tu host (sin barra final, HTTPS).
 *   3) En Render, APP_CORS_ALLOWED_ORIGINS debe incluir tu origen de Vercel, p. ej. https://tu-app.vercel.app
 *   Debe terminar en /api y estar incluida en app.cors.allowed-origins del backend.
 *
 * Alternativa Vercel sin CORS: apiUrl='/api' + rewrite en vercel.json a tu backend (proxy de Vercel).
 */
export const environment = {
  production: true,
  apiUrl: 'https://REEMPLAZA-POR-TU-BACKEND.onrender.com/api',
};
