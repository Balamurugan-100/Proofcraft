# Proofcraft

An always-on, learning-first development workflow for Pi.

The extension automatically guides every coding task through:

```text
Think → approval → Build → Verify
```

- **Think** analyzes the repository, researches relevant references, and creates a plan.
- **Build** implements only the approved plan.
- **Verify** runs checks, inspects the diff, and reports evidence.

Learning mode is enabled by default and can be changed with `/learning on|off|deep`.

## Try locally

From this repository:

```bash
pi -e ./extensions/proofcraft.ts
```

## Install globally

After publishing this repository to GitHub, install it into Pi's personal package
configuration:

```bash
pi install git:github.com/Balamurugan-100/Proofcraft
```

The package then loads automatically in every Pi project. Check it with:

```text
/proofcraft
```

## Commands

- `/proofcraft` — show the active workflow
- `/learning on` — concise teaching (default)
- `/learning deep` — more questions and explanations
- `/learning off` — concise execution while retaining workflow rules

## Safety

The extension injects workflow guidance into every agent run. It does not claim that
verification passed unless the agent has fresh command or test evidence.
