# Build em duas etapas: compila com Maven (JDK), roda so com JRE --
# a imagem final nao carrega o toolchain de build, so o jar e o runtime.

FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Copia so o wrapper/pom primeiro pra cachear as dependencias entre builds
# (so reprocessa "mvn dependency" quando o pom.xml muda, nao a cada
# alteracao de codigo).
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw -q dependency:go-offline

COPY src src
RUN ./mvnw -q -DskipTests package

FROM eclipse-temurin:21-jre AS runtime
WORKDIR /app
RUN useradd --system --create-home appuser
COPY --from=build /app/target/*.jar app.jar
USER appuser

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
