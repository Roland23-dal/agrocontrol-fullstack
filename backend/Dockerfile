# Backend Spring Boot -> imagen para Render (Docker). Render no tiene runtime "Java" nativo.
# Construir: contexto = carpeta backend/.   docker build -t agrocontrol-backend ./backend

# ---- Etapa 1: compilar con Maven (JDK 17, tu proyecto target 17) ----
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q clean package -DskipTests

# ---- Etapa 2: imagen ligera de ejecucion ----
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/agrocontrol-0.0.1-SNAPSHOT.jar app.jar
# Render inyecta PORT en runtime; tu app usa server.port=${PORT:8082}. EXPOSE es informativo.
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
