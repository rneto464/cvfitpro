@echo off
echo ===========================================
echo  🚀 Build Otimizado do Docker cvPro
echo ===========================================

echo.
echo ⚡ Usando Docker BuildKit para builds mais rápidos...
set DOCKER_BUILDKIT=1
set BUILDKIT_PROGRESS=plain

echo.
echo 📦 Buildando com cache...
docker-compose build --parallel

echo.
echo ✅ Build completo!
echo 🌐 Iniciando container...
docker-compose up -d

echo.
echo 📊 Status dos containers:
docker ps

echo.
echo 🔍 Para ver logs: docker-compose logs -f
echo 🛑 Para parar: docker-compose down