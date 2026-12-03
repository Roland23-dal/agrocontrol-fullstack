# AgroControl APF3 — Despliegue web (Camino A)

**Camino A elegido:** frontend **Vercel** + backend **Render (Spring Boot)** + **MySQL gestionado externo**.
Sigue siendo **Spring Boot + MySQL + JWT**. **No** se usa PostgREST. **No** hay que instalar MySQL. **No** hay que usar H2 en producción.
Render **no ofrece MySQL gestionado** (su base integrada es **PostgreSQL**); por eso la BD MySQL va aparte.

```
[Angular SPA en Vercel]  --HTTPS-->  [Spring Boot en Render]  --JDBC MySQL-->  [MySQL gestionado]
   apiUrl=https://<backend>.onrender.com/api      perfil "mysql"              externo (gratis)
   CORS abre origen Vercel                        JWT_SECRET                  (TiDB / Railway MySQL)
```

## 0. Prerequisitos
- Cuentas gratis: **GitHub**, **Vercel**, **Render**, y del proveedor de BD MySQL (**TiDB Cloud** o **Railway**).
- Proyecto **pusheado a GitHub** (`main`): `frontend/`, `backend/`, `render.yaml`, `frontend/vercel.json`, `docs/`.
- **No commitear secretos**. `.gitignore` ya ignora `.env`, `target/`, `dist/`, `node_modules/`. Usa `backend/.env.example` como plantilla.

## 1. Cambios en el repo (ya aplicados por el agente)
- `backend/.../application.properties`: `server.port=${PORT:8082}` (Render inyecta `$PORT`; local sigue en 8082).
- `frontend/src/environments/environment.prod.ts`: `apiUrl` apuntando a Render; **rellena el placeholder** `REEMPLAZA-POR-TU-BACKEND`.
- `frontend/vercel.json`: output `dist/agrocontrol-web/browser`, `npm run build:prod`, rewrite SPA.
- `render.yaml`: Blueprint backend (`rootDir=backend`, `mvn clean package -DskipTests`, `java -jar ...`, perfil `mysql`, env).
- `backend/.env.example`, `frontend/.env.example`, este `docs/DESPLIEGUE.md`.
- **Sin cambios de lógica.** Perfil `mysql` + `mysql-connector-j` + `MySQLDialect` + `JWT_SECRET` + CORS por entorno **ya existían**.

## 2. Base de datos MySQL (la "lo otro")
### Opción recomendada (gratis, sin instalar): TiDB Cloud Serverless
1. Cuenta **TiDB Cloud** (gratis, sin tarjeta). **Create Cluster → Serverless/Starter**; elige región.
2. `CREATE DATABASE IF NOT EXISTS agrocontrol_db;`
3. Toma host/usuario/password y arma JDBC (**puerto 4000, TLS**):
   `jdbc:mysql://<host>:4000/agrocontrol_db?useSSL=true&requireSSL=true&serverTimezone=UTC&allowPublicKeyRetrieval=true`
4. `SPRING_PROFILES_ACTIVE=mysql`, `SPRING_DATASOURCE_URL/_USERNAME/_PASSWORD`, `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.TiDBDialect`.
   - TiDB es **MySQL-compatible, no MySQL 8 puro**. Con `MySQLDialect` suele funcionar; `TiDBDialect` es más seguro. **No verificado en vivo.**
### Opción MySQL 8 real: Railway
- **Railway → New Project → + New → Database → MySQL**. Variables `MYSQLHOST/MYSQLPORT/MYSQLDATABASE/MYSQLUSER/MYSQLPASSWORD`.
- Usa la **conexión pública** (backend en Render, no mismo proyecto). `jdbc:mysql://<host>:<port>/<db>?useSSL=true&serverTimezone=UTC`, `MySQLDialect`. Puerto 3306.
- Railway free = trial + crédito mensual; **no siempre-gratis**. Verifica vigencia.
### NO usar
- **PostgREST** (no es MySQL ni Spring Boot; ver conversación). **Render PostgreSQL** (rompe requisito MySQL → sería Camino B). **H2 en producción** (memoria + `create-drop`).
- **Aiven free MySQL** (Aiven cerró ese gratis; EOL **21-dic-2026**). **PlanetScale free** (quitó plan gratis).
> **Render no tiene MySQL gestionado.** La base no está literalmente "en Render"; backend + frontend sí.

## 3. Backend en Render
1. **New + → Web Service** → repo GitHub. **Root Directory `backend`**. Runtime **Java**.
2. Build `mvn clean package -DskipTests`. Start `java -jar target/agrocontrol-0.0.1-SNAPSHOT.jar`. Plan `free`. Health check `/`.
   - O usa **Blueprint** con `render.yaml` (raíz). El nombre del jar es `agrocontrol-0.0.1-SNAPSHOT.jar` (`pom.xml`).
3. **Environment** (NO en repo):
   - `SPRING_PROFILES_ACTIVE=mysql`
   - `SPRING_DATASOURCE_URL` / `SPRING_DATASOURCE_USERNAME` / `SPRING_DATASOURCE_PASSWORD`
   - `JWT_SECRET` = Base64 ≥256 bits: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. (Si no, se usa el valor **por defecto del repo**; no en producción.)
   - `APP_CORS_ALLOWED_ORIGINS=https://<tu-app>.vercel.app` (tu dominio Vercel exacto, https, sin `/`; varios con comas). Rellena tras el Paso 4.
   - `SPRING_JPA_DATABASE_PLATFORM` opcional (`MySQLDialect` defecto / `TiDBDialect`).
   - Puerto: nada; `server.port=${PORT:8082}` usa `$PORT` de Render.
4. **Deploy.** `GET https://<backend>.onrender.com/` → **200**. Copia `https://<backend>.onrender.com`.
5. **Perfil `mysql`** (ya en repo): `ddl-auto=update`, `MySQLDialect`, `spring.sql.init.mode=never`, `defer-datasource-initialization`. **No** ejecuta `data.sql` en MySQL; `DataInitializer` crea roles + `admin/user/guest` **si no existen**.
6. **⚠️ Cambia contraseñas de producción.** `DataInitializer` crea `admin/admin123`, `user/user123`, `guest/guest123`. **No dejes `admin123`.** Edita `DataInitializer` antes de desplegar, o cambia la contraseña en BD (BCrypt) / crea tu admin. 
7. **⚠️ Cold start (Render gratis):** duerme por inactividad; **1.ª petición tras un rato tarda** (arranque + BD). No es error; reintenta. Tu `errorInterceptor` puede avisar "sin conexión". Plan de pago o "keep-alive" si lo evitas.

## 4. Frontend en Vercel
1. **Add New → Project** → repo. **Root Directory `frontend`**. Preset **Angular**.
2. Build `npm run build:prod`. Output `dist/agrocontrol-web/browser`. Node **20.19+/22**. (`vercel.json` ya lo fija.)
3. **apiUrl:** Vercel **no inyecta** env de Angular automáticamente. Pon la URL de Render en `environment.prod.ts` y commitea, reemplazando `REEMPLAZA-POR-TU-BACKEND`, p. ej. `https://agrocontrol-backend.onrender.com/api`.
   - **Alternativa sin CORS (Vercel proxy):** `apiUrl:'/api'` + en `vercel.json` añadir rewrite `{ "source": "/api/(.*)", "destination": "https://<backend>.onrender.com/api/$1" }`. Entonces el navegador va same-origin. (No activado por defecto.)
4. **Deploy.** Copia `https://<app>.vercel.app`. Rutas Angular por rewrite SPA. (Dominio propio opcional; añade su origen a CORS.)
5. **Vuelve a Render** → `APP_CORS_ALLOWED_ORIGINS=https://<app>.vercel.app` → **redeploy backend**. Redeploy frontend si cambió `apiUrl`.

## 5. Orden recomendado (sin "huevo-gallina")
1. BD MySQL lista. → 2. Backend Render con env (CORS puede ir después). → 3. Copia URL backend. → 4. `apiUrl`. → 5. Frontend Vercel. → 6. Copia URL Vercel. → 7. `APP_CORS_ALLOWED_ORIGINS`. → 8. Redeploy ambos. → 9. Verificar.

## 6. Verificación end-to-end (checklist)
Backend:
- `GET /` → 200; `POST /api/auth/login` admin → 200 + `token` JWT + `roles`.
- `GET /api/productores` sin token → **401**; con `Authorization: Bearer` → **200**; rol insuficiente → **403**; validación → **400**; no encontrado → **404**.
- **CORS** sin errores; origen Vercel permitido.
- **MySQL** tiene tablas (`usuarios`,`roles`,`usuarios_roles`,`productores`,`parcelas`,`cultivos`,`campanas_agricolas`,`cosechas`) vía `ddl-auto=update`; no H2.
Frontend (Vercel):
- Login recibe JWT; `localStorage`; rol; `returnUrl`; **Cerrar sesión**.
- CRUD crear/editar/listar/borrar; listas/tarjetas consumen REST.
- Rutas protegidas `authGuard`; **roleGuard** (`/usuarios` solo ADMIN; `nuevo/editar` ADMIN+USER); **interceptor** inyecta `Bearer`; 401→login; 403→aviso.
- HTTPS ambos; `apiUrl=https://<backend>.onrender.com/api`.

## 7. Seguridad / no secretos
- `JWT_SECRET` propio (no el por defecto del repo), `admin123` cambiado, sin H2 prod, `show-sql` off, CORS restringido a tus orígenes, HTTPS.
- Secretos BD solo en env de Render; `.env` no versionado (`backend/.env.example` solo plantilla).

## 8. Si prefieres DB en Render (NO MySQL)
**Camino B** (no es PostgREST): Render **PostgreSQL** + Spring Boot; driver `org.postgresql`, `PostgreSQLDialect`, perfil `postgres`, `SPRING_PROFILES_ACTIVE=postgres`. **Rompe el requisito MySQL.** No preparado por defecto; pídelo si lo quieres.

---

## Comandos locales (para revalidar antes de subir)
```bash
cd backend  && mvn test                 # 48 tests, BUILD SUCCESS
cd frontend && npm install && npm run build:prod   # output dist/agrocontrol-web/browser
# local sin instalar nada: backend con H2 por defecto + npm start
```
