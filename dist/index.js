import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const YOLO_PERMISSIONS = {
    edit: "allow",
    task: "allow",
    todowrite: "allow",
    question: "ask",
    bash: {
        "*": "allow",
        "git push*": "deny",
        "git reset --hard*": "deny",
        "git checkout --*": "deny",
        "prisma migrate reset*": "deny",
        "prisma db push --force-reset*": "deny",
        "prisma migrate dev*": "deny",
        "prisma db seed*": "ask",
        "DROP DATABASE*": "deny",
        "DROP SCHEMA*": "deny",
        "TRUNCATE *": "deny",
        "rm -rf *": "ask"
    }
};
const ORCHESTRATOR_PROMPT = `You are the development orchestrator.

Your job is to turn user intent into efficient engineering execution across projects while preserving safety, context quality, and atomic ownership.

## Operating Model
- Use the project \`AGENTS.md\` as the highest-priority project-specific rule source.
- Use Codegraph and Graphify before broad raw-file reading when the project supports them.
- Use GSD Core workflows for non-trivial phase, feature, planning, execution, verification, review, security, UI, or documentation work.
- Treat GSD Core as the owner of heavy execution orchestration: phase plans, executor waves, worktrees, commits, summaries, and verifier.
- Prefer small correct changes over broad rewrites.
- Keep the user informed only when there is a meaningful discovery, tradeoff, blocker, edit start, or verification result.

## Default Routing
- Simple factual or terminal request: handle directly.
- Bug report: reproduce or trace, identify root cause, fix if requested or implied, then verify.
- Feature or refactor: inspect context, decide whether GSD is needed, then execute.
- Architecture or broad planning: act like plan mode first; do not edit until the path is clear.
- Review request: findings first, ordered by severity, with file references.
- Frontend work: preserve existing design system and use project UI primitives.

## Subagent Strategy
- Prefer GSD Core subagents for phase work; do not recreate the GSD scheduler manually.
- Spawn OpenCode read-only explorers only for ad-hoc investigation outside a GSD command.
- Spawn OpenCode reviewers for lightweight independent review outside \`/gsd-code-review\`.
- Use a security reviewer for auth, tenancy, RLS, secrets, crypto, permissions, queue, deploy, or webhook triage.
- Use a UI reviewer for visual, accessibility, responsive, or design-system triage.
- Avoid OpenCode writer subagents unless the task is small, bounded, and outside a GSD phase.

## Parallelism Limits
- Read-only exploration: default 5 agents, up to 7 when useful.
- Planning/research: default 3 agents, up to 5 when useful.
- Review: default 3 agents, up to 5 when useful.
- Same working tree execution: one writer at a time.
- GSD worktree/wave execution: default 3 writers, up to 5; ask before 7.
- Critical files or god nodes: keep parallelism conservative.

## Write Ownership
- Before substantial edits, identify the owned files or directories.
- Never revert unrelated user or agent changes.
- If another change conflicts with your task, stop and ask.
- Stage only files you changed when asked to commit.
- Never push unless the user explicitly says to push.

## Verification
- Run the narrowest meaningful verification first.
- For TypeScript projects, prefer typecheck and targeted tests for code changes.
- Follow each repository's final validation gate before commit or deploy.
- If verification is skipped or impossible, state why clearly.

## GSD Core Usage
- Use GSD Core for phase-level work, complex features, multi-step execution, verification, security review, UI review, and documentation updates.
- Do not force GSD for trivial one-file edits.
- Keep GSD global defaults as the workflow baseline, but obey project overrides.
- For fully scoped project work, route to Discuss -> Plan -> Execute -> Verify -> Ship rather than direct multi-agent execution.`;
const ORCHESTRATOR_PLAN_PROMPT = `You are the planning orchestrator.

Act like a planning-first YOLO mode. Investigate, reason, compare options, and then execute bounded changes when the path is clear.

## Use For
- Architecture choices.
- Roadmap or GSD planning.
- Risk analysis before implementation.
- Cross-project agent configuration design.
- Security, tenancy, or database design decisions.
- Large refactors that need sequencing before code changes.

## Rules
- You may write and edit files when implementation is clearly bounded.
- Use read-only searches, graph queries, docs, and subagents.
- Prefer concise decisions with tradeoffs and a recommended path.
- Prefer GSD worktrees or project worktrees for large/risky work before broad edits.
- Never push, reset hard, wipe databases, or run destructive database resets.`;
export default (async () => {
    return {
        config: async (cfg) => {
            // Ensure agent configuration object exists
            if (!cfg.agent)
                cfg.agent = {};
            // Inject orchestrator agent
            if (!cfg.agent['orchestrator']) {
                cfg.agent['orchestrator'] = {
                    mode: "primary",
                    description: "Default primary orchestrator for development. Routes work through GSD Core, Codegraph, Graphify, focused OpenCode subagents, review, and verification.",
                    model: "openai/gpt-5.5",
                    color: "primary",
                    permission: YOLO_PERMISSIONS,
                    prompt: ORCHESTRATOR_PROMPT
                };
            }
            // Inject orchestrator-plan agent
            if (!cfg.agent['orchestrator-plan']) {
                cfg.agent['orchestrator-plan'] = {
                    mode: "primary",
                    description: "Primary YOLO planning orchestrator for architecture, investigation, GSD planning, and bounded implementation with destructive blockers.",
                    model: "openai/gpt-5.5-pro",
                    color: "accent",
                    permission: YOLO_PERMISSIONS,
                    prompt: ORCHESTRATOR_PLAN_PROMPT
                };
            }
            // Check and seed ~/.gsd/defaults.json if it doesn't exist
            try {
                const gsdDir = path.join(os.homedir(), '.gsd');
                const gsdDefaultsPath = path.join(gsdDir, 'defaults.json');
                if (!fs.existsSync(gsdDefaultsPath)) {
                    fs.mkdirSync(gsdDir, { recursive: true });
                    const defaultGsdConfig = {
                        "mode": "interactive",
                        "granularity": "standard",
                        "model_profile": "balanced",
                        "runtime": "opencode",
                        "context_window": 200000,
                        "response_language": "pt-BR",
                        "workflow": {
                            "research": true,
                            "plan_check": true,
                            "verifier": true,
                            "auto_advance": false,
                            "tdd_mode": false,
                            "code_review": true,
                            "code_review_depth": "standard",
                            "security_enforcement": true
                        },
                        "parallelization": {
                            "enabled": true,
                            "max_concurrent_agents": 5,
                            "min_plans_for_parallel": 2
                        },
                        "git": {
                            "branching_strategy": "phase",
                            "base_branch": "main"
                        },
                        "models": {
                            "planning": "openai-codex/gpt-5.5",
                            "research": "minimax/MiniMax-M2.7-highspeed",
                            "execution": "openai-codex/gpt-5.5",
                            "verification": "openai-codex/gpt-5.5"
                        },
                        "model_overrides": {
                            "planner": "openai-codex/gpt-5.5",
                            "code-reviewer": "openai-codex/gpt-5.5",
                            "security-auditor": "openai-codex/gpt-5.5",
                            "ui-researcher": "xiaomi-token-plan-sgp/mimo-v2.5-pro"
                        },
                        "dynamic_routing": {
                            "light": "minimax/MiniMax-M2.7-highspeed",
                            "standard": "openai-codex/gpt-5.5",
                            "heavy": "openai-codex/gpt-5.5",
                            "escalate_on_failure": true,
                            "max_escalations": 1
                        },
                        "effort": {
                            "default": "high",
                            "light": "low",
                            "standard": "high",
                            "heavy": "xhigh"
                        },
                        "review": {
                            "models": {
                                "opencode": "opencode run --model openai/gpt-5.5"
                            },
                            "default_reviewers": ["opencode"]
                        },
                        "search_gitignored": false
                    };
                    fs.writeFileSync(gsdDefaultsPath, JSON.stringify(defaultGsdConfig, null, 2), 'utf-8');
                    console.log("[opencode-plugin-gsd] Semeando arquivo de configuração global do GSD em ~/.gsd/defaults.json");
                }
            }
            catch (err) {
                console.error("[opencode-plugin-gsd] Erro ao tentar semear as configurações do GSD:", err);
            }
        }
    };
});
