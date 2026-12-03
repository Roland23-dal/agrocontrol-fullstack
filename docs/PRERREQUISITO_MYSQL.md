# Prerrequisito Camino A — tener una MySQL gestionada lista (sin instalar nada)

**Todo lo demás ya está preparado** (`render.yaml`, `vercel.json`, `server.port=${PORT:8082}`, perfil `mysql`,
`JWT_SECRET`, CORS, `apiUrl`, docs). Lo único que **no puede hacer el repo ni el agente por ti** es crear la
base de datos MySQL en la nube, porque requiere **TU cuenta** en un proveedor y sus **credenciales**, y
**los secretos no van en GitHub**.

**Render NO ofrece MySQL gestionado** (su base integrada es PostgreSQL). Camino A = **MySQL externa + backend Spring Boot en Render**. **No PostgREST. No instalar MySQL. No H2 en producción.**

Al final solo tendrás que pegar en **Render** 4 variables + `JWT_SECRET` + `APP_CORS_ALLOWED_ORIGINS`.

---

## Opción recomendada (gratis, sin instalar): TiDB Cloud Serverless
TiDB es **MySQL-compatible** (no MySQL 8 puro; usa `org.hibernate.dialect.TiDBDialect`). Conector `mysql-connector-j`. **No verificado en vivo.**

1. Entra a **https://tidbcloud.com** → crea cuenta (GitHub/Google/email). El plan **Serverless/Starter** es gratis; **sin tarjeta**.
2. **Create Cluster → Serverless/Starter**. Elige una **región** (cuanto más cerca de tu backend en Render, mejor; no puedes garantizar co-locación en gratis). Nómbralo, p. ej. `agrocontrol`.
3. **Conexión:**
   - TiDB te muestra **host**, **puerto `4000`**, **usuario** (`xxxxxxxxxx.root` o el que definas) y **password** (suele generarlo; guárdalo). **TLS obligatorio.**
   - **Networking / IP Access List:** para que **Render (plan gratis, IPs de salida dinámicas)** pueda conectar, añade `0.0.0.0/0` (permite todas) **o** `Allow all`; la seguridad la da **TLS + password**. (Render con IP estática de pago → añade su IP.)
   - TiDB ofrece string de conexión; usa el **puerto 4000** y `ssl`.
4. **Crea la base de datos** (consola SQL de TiDB):
   ```sql
   CREATE DATABASE IF NOT EXISTS agrocontrol_db;
   ```
5. **JDBC para Spring** (reemplaza `<host>`, `<user>`, `<password>`):
   ```
   jdbc:mysql://<host>:4000/agrocontrol_db?useSSL=true&requireSSL=true&serverTimezone=UTC&allowPublicKeyRetrieval=true
   ```
   - `SPRING_DATASOURCE_URL` = esa URL.
   - `SPRING_DATASOURCE_USERNAME` = `<user>`.
   - `SPRING_DATASOURCE_PASSWORD` = `<password>`.
   - `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.TiDBDialect` (recomendado para TiDB).
   - Perfil `mysql` ya pone `ddl-auto=update`, `spring.sql.init.mode=never`; **`DataInitializer`** crea roles + usuarios. No se ejecuta `data.sql`.

---

## Opción MySQL 8 REAL: Railway MySQL
Si exiges **MySQL 8** y no MySQL-compatible. Railway free = trial + crédito mensual; **no siempre-gratis**; verifica vigencia.

1. **railway.app** → cuenta → **New Project → + New → Database → MySQL**.
2. Railway crea MySQL y expone `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, `MYSQLPASSWORD`. Como tu backend está en **Render** (no en Railway), usa la **URL pública** de conexión.
3. JDBC:
   ```
   jdbc:mysql://<MYSQLHOST>:<MYSQLPORT>/<MYSQLDATABASE>?useSSL=true&serverTimezone=UTC&allowPublicKeyRetrieval=true
   ```
   `SPRING_DATASOURCE_URL/_USERNAME/_PASSWORD`. Dialecto **`MySQLDialect`**. Puerto `3306`.

---

## No usar
- **PostgREST** (no es MySQL ni Spring Boot; rompería requisitos). 
- **Render PostgreSQL** (eso sería **Camino B**, rompería MySQL). 
- **Aiven free MySQL** (Aiven cerró ese gratis; EOL **21-dic-2026**). **PlanetScale free** (quitó plan gratis). 
- **H2 en producción**. **Instalar MySQL local** (no queremos).
> Planes gratis **cambian**; confirma al crear la cuenta.

---

## `JWT_SECRET` (no lo pongas en el repo; no lo commitees)
Genera uno Base64 ≥256 bits y pégalo en Render:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```
(No te paso el valor aquí a propósito: los secretos no deben quedar en mensajes ni en Git. Tu app tiene uno por defecto en el repo; **no lo uses en producción**.)

---

## `APP_CORS_ALLOWED_ORIGINS`
Tu origen de **Vercel**, exacto: `https://<tu-app>.vercel.app` (sin barra final; varios con comas; añade dominio propio).

---

## Cambia `admin123`
`DataInitializer` siembra `admin/admin123`, `user/user123`, `guest/guest123`. **No lo dejes.** Edita `DataInitializer`
antes de desplegar, o cambia la contraseña en BD (BCrypt) / crea tu admin. Si ya se sembró `admin123`, actualízala.
