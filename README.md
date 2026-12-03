# AgroControl - APF3 (Back-end Spring Boot + Front-end Angular)

Sistema Web para Gestion y Trazabilidad de Produccion Agricola - Desarrollo Web Integrado (UTP).

```
agrocontrol_APF3/
  backend/    API REST (Spring Boot 3.3, JPA, JWT, CORS)   -> http://localhost:8082
  frontend/   Angular 19 + SASS                             -> http://localhost:4200
  docs/       arquitectura y plan de pruebas / evidencias
  agrocontrol.code-workspace   abrir con VS Code
```

Inicio rapido (detalle en la "Guia de inicializacion" en PDF):
1. `cd backend && mvn spring-boot:run`  (o F5 en VS Code)
2. `cd frontend && npm install && npm start`
3. Abrir http://localhost:4200 e ingresar con `admin / admin123`.

Postman: `backend/AgroControl.postman_collection.json` (ejecutar primero Auth > Login ADMIN).

## Ejecucion local (detalle)

**Requisitos:** Java 17+, Maven, Node 20.19+ o 22 LTS. No hace falta instalar BD: por defecto **H2 en memoria**; para **MySQL** usa el perfil `mysql` (`backend/src/main/resources/application-mysql.properties`).

1. Backend (puerto 8082): `cd backend && mvn spring-boot:run`  (H2 + datos de prueba; `admin / admin123`)
   - MySQL: `cd backend && mvn spring-boot:run -Dspring-boot.run.profiles=mysql` (MySQL 8 en localhost:3306 o `SPRING_DATASOURCE_*`; crea base `agrocontrol_db`)
   - Pruebas: `cd backend && mvn test`
2. Frontend (puerto 4200): `cd frontend && npm install && npm start`
3. Abrir http://localhost:4200 e ingresar con `admin / admin123`.

Config frontend: `frontend/src/environments/environment.ts` (`apiUrl` = `http://localhost:8082/api`).

## Despliegue (web) - Camino A

App desplegada (ejemplo): frontend **Vercel** + backend **Render** + **MySQL gestionado** (TiDB Cloud Serverless / MySQL 8; **Render no ofrece MySQL**, su base integrada es PostgreSQL; **no** se usa PostgREST).

- **Frontend (Vercel):** root directory `frontend`, `npm run build:prod`, output `dist/agrocontrol-web/browser`, `frontend/vercel.json` (rewrite SPA). En `frontend/src/environments/environment.prod.ts` pon `apiUrl=https://<tu-backend>.onrender.com/api`.
- **Backend (Render, Docker):** `render.yaml`, `backend/Dockerfile` (Render no tiene runtime Java nativo; usa **Docker**). `server.port=${PORT:8082}`. Env: `SPRING_PROFILES_ACTIVE=mysql`, `SPRING_DATASOURCE_URL/_USERNAME/_PASSWORD`, `JWT_SECRET` (Base64 >=256-bit, **no** el valor del repo), `APP_CORS_ALLOWED_ORIGINS=https://<tu-app>.vercel.app`, (`SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.TiDBDialect` si TiDB). No H2 en produccion.
- **Base de datos:** MySQL gestionada; `CREATE DATABASE agrocontrol_db;`; Spring `ddl-auto=update` crea tablas; `DataInitializer` siembra roles `ADMIN/USER/GUEST` + `admin/user/guest` si no existen. **Cambia las contraseñas por defecto.**
- **CORS:** origen del frontend en `APP_CORS_ALLOWED_ORIGINS`.
- **Paso a paso completo + checklist + seguridad + prerequisito MySQL:** `docs/DESPLIEGUE.md`, `docs/PRERREQUISITO_MYSQL.md`. `docs/Arquitectura_Integracion.md`, `docs/Plan_de_Pruebas_y_Evidencias.md`. No commitees secretos.
