/**
 * Sobe a API para os testes de ponta a ponta, sempre num banco limpo:
 * 1. compila a API;
 * 2. apaga o banco de teste (por padrão `rotta_e2e`, separado do banco de desenvolvimento);
 * 3. roda a API em HTTPS, que aplica as migrations e o seed de demonstração ao subir.
 *
 * A conexão vem de E2E_CONEXAO. O padrão é o PostgreSQL do docker-compose.yml (senha só local).
 */
import { spawn, spawnSync } from 'node:child_process'

const conexao =
  process.env.E2E_CONEXAO ?? 'Host=localhost;Port=5432;Database=rotta_e2e;Username=rotta;Password=rotta_local'

const env = {
  ...process.env,
  ConnectionStrings__Rotta: conexao,
  ASPNETCORE_ENVIRONMENT: 'Development', // seed de demonstração e "hoje" fixo em 01/12/2026
  Login__TentativasPorMinuto: '1000', // o fluxo entra várias vezes seguidas; o limite tem teste próprio na API
  Logging__LogLevel__Default: 'Warning',
}
const opcoes = { cwd: 'api', env, stdio: 'inherit', shell: process.platform === 'win32' }

function rodar(...args) {
  const r = spawnSync('dotnet', args, opcoes)
  if (r.status !== 0) process.exit(r.status ?? 1)
}

rodar('build', 'src/Rotta.Api', '--nologo', '-v', 'q')
rodar('tool', 'restore')
rodar('tool', 'run', 'dotnet-ef', 'database', 'drop', '--force', '--no-build',
  '--project', 'src/Rotta.Infrastructure', '--startup-project', 'src/Rotta.Api')

const api = spawn('dotnet', ['run', '--no-build', '--project', 'src/Rotta.Api', '--launch-profile', 'https'], opcoes)
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => api.kill(sinal))
api.on('exit', (codigo) => process.exit(codigo ?? 0))
