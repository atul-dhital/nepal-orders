FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish -c Release -o /out
FROM build AS coverage
RUN dotnet tool install --version 18.12.0 --tool-path /tools dotnet-coverage
WORKDIR /out
ENV ASPNETCORE_HTTP_PORTS=8080 DOTNET_CLI_HOME=/tmp
USER app
ENTRYPOINT ["/tools/dotnet-coverage","collect","--session-id","orders","dotnet","Orders.dll"]

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out .
USER app
ENTRYPOINT ["dotnet","Orders.dll"]
