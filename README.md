# Craft

An always-on, learning-first development workflow for Pi.

Craft guides every coding task through:

```text
Think → approval → Build → Verify
```

- **Think** analyzes the repository, researches relevant references, and creates a plan.
- **Build** implements only the approved plan.
- **Verify** runs checks, inspects the diff, and reports evidence.

## Learning rules

Craft keeps learning focused:

1. **Think first** — ask what the developer expects before explaining when practical.
2. **Teach at the decision point** — explain only the concept needed now.
3. **Let the developer reason** — ask for a prediction or explain-back when useful.
4. **Verify and reflect** — summarize what changed, why it works, and what was learned.

Learning mode is enabled by default and can be changed with `/learning on|off|deep`.

## Code and PR quality

Craft reuses existing code and conventions, avoids unnecessary abstractions and
unrelated cleanup, keeps diffs minimal, and limits each PR to one clear outcome.

## Autonomous mode

Autonomous mode is deliberately opt-in. It removes the normal approval pause after
Think, so Craft can continue through a well-understood task without waiting.

Request it only when necessary:

```text
/autonomous on
```

Craft shows a strong warning and requires confirmation. During execution it reports
concise `[THINK]`, `[BUILD]`, and `[VERIFY]` actions plus their results. It returns
to approval-gated mode when the session starts again. Disable it immediately with:

```text
/autonomous off
```

## Try locally

From this repository:

```bash
pi -e ./extensions/craft.ts
```

## Install globally

After publishing this repository to GitHub, install it into Pi's personal package
configuration:

```bash
pi install git:github.com/Balamurugan-100/Proofcraft
```

The package then loads automatically in every Pi project. Check it with:

```text
/craft
```

## Commands

- `/craft` — show the active workflow
- `/learning on` — focused teaching (default)
- `/learning deep` — extra questions and explanations
- `/learning off` — concise execution while retaining workflow rules
- `/autonomous on` — request confirmed autonomous execution
- `/autonomous off` — restore approval-gated execution

## Safety

The extension injects workflow guidance into every agent run. It does not claim that
verification passed unless the agent has fresh command or test evidence.
