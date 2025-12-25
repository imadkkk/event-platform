# ===== Build stage =====
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app

COPY pom.xml ./
COPY mvnw ./
COPY .mvn .mvn
RUN chmod +x mvnw

# Copie du code ensuite (meilleur cache)
COPY src ./src

# Build direct (sans go-offline fragile)
RUN ./mvnw -DskipTests package

# ===== Run stage =====
FROM eclipse-temurin:17-jre
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080
VOLUME ["/data"]

ENTRYPOINT ["java","-jar","app.jar"]
