# API da Rotta para a Render (ADR 2026-12-11-hospedagem-da-api). Contexto do build: a pasta api/.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restaura antes de copiar o código, para o cache do Docker reaproveitar os pacotes.
COPY Directory.Build.props ./
COPY src/Rotta.Domain/Rotta.Domain.csproj src/Rotta.Domain/
COPY src/Rotta.Application/Rotta.Application.csproj src/Rotta.Application/
COPY src/Rotta.Infrastructure/Rotta.Infrastructure.csproj src/Rotta.Infrastructure/
COPY src/Rotta.Api/Rotta.Api.csproj src/Rotta.Api/
RUN dotnet restore src/Rotta.Api/Rotta.Api.csproj

COPY src/ src/
RUN dotnet publish src/Rotta.Api/Rotta.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app ./
# A borda da Render encerra o HTTPS e chega aqui por HTTP na porta 8080 (a mesma de PORT no render.yaml).
ENV ASPNETCORE_HTTP_PORTS=8080 \
    DOTNET_RUNNING_IN_CONTAINER=true
EXPOSE 8080
# Usuário sem privilégios, que a imagem oficial já traz.
USER $APP_UID
ENTRYPOINT ["dotnet", "Rotta.Api.dll"]
