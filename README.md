# OpenCode Plugin GSD

Este plugin configura automaticamente o seu OpenCode com as melhores práticas de integração com o **GSD Core** e adiciona agentes de execução com permissões otimizadas (YOLO seguro).

## O que ele faz?
1. **Injeta os agentes globais**:
   - `orchestrator`: Orquestrador focado em roteamento e execução.
   - `orchestrator-plan`: Orquestrador focado no planejamento.
2. **Aplica permissões YOLO seguras**:
   - Libera permissões rotineiras (`bash: "*": allow`, `edit: allow`).
   - Bloqueia automaticamente comandos destrutivos (`git push`, `prisma migrate reset`, `DROP DATABASE`).
3. **Inicia a configuração GSD**:
   - Cria automaticamente o arquivo `~/.gsd/defaults.json` com configurações balanceadas e suporte ao runtime do OpenCode caso não exista.

## Como instalar
Para instalar localmente no seu ambiente OpenCode:
```bash
npm install -g opencode-plugin-gsd
```

No arquivo `~/.config/opencode/opencode.json`, adicione:
```json
{
  "plugin": [
    "opencode-plugin-gsd"
  ]
}
```

## Como compilar para testar localmente
```bash
cd opencode-plugin-gsd
npm install
npm run build
```

Adicione o caminho absoluto no seu `opencode.json` para testar localmente:
```json
{
  "plugin": [
    "/Users/seu-usuario/Config Agents/opencode-plugin-gsd/dist/index.js"
  ]
}
```
