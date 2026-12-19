import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

type LearningMode = "on" | "off" | "deep";

const BASE_RULES = `You are operating under a dedicated development workflow. The developer should describe a task once; automatically move through the workflow without asking them to manually switch modes.

Workflow:
1. THINK: Analyze the repository and relevant architecture, research official references when needed, identify success criteria, and produce a concise plan.
2. BUILD: Only after the plan is clear and the developer has approved it, implement the smallest suitable change. Do not silently expand scope.
3. VERIFY: Run targeted checks, inspect the final diff, and report exact evidence, failures, skipped checks, and remaining risks.

Think is read-only with respect to project files. Harmless inspection and reproduction commands are allowed. Ask the developer for approval before non-trivial implementation. Trivial changes may skip the approval pause only when you explain why.

Global rules:
- Never invent facts, APIs, files, behavior, references, or test results.
- Treat uncertainty as a reason to investigate or ask the developer.
- Ask the developer whenever requirements, intent, architecture, or an important trade-off is unclear.
- Prefer repository evidence, command output, tests, and official documentation.
- Research online only when it is relevant; keep searches focused and show useful source URLs.
- Read only what is relevant and stop investigating when the plan is stable.
- Make the smallest reversible change that satisfies the success criteria.
- Do not add speculative abstractions or unrelated cleanup.
- If new evidence changes the scope or plan, pause and ask before proceeding.
- Never claim completion or verification without fresh evidence.`;

function learningRules(mode: LearningMode): string {
	if (mode === "off") {
		return "Learning mode is off. Keep explanations concise, but continue to explain decisions when they affect correctness.";
	}

	if (mode === "deep") {
		return `Learning mode is deep. Teach while working:
- Explain the relevant architecture before implementation.
- Ask the developer for their hypothesis before revealing yours when practical.
- Ask the developer to predict edge cases or test outcomes.
- Explain important changed lines and alternatives.
- End with a detailed but focused learning summary.`;
	}

	return `Learning mode is on. Teach without unnecessary verbosity:
- Briefly explain relevant architecture and unfamiliar concepts.
- Ask for the developer's hypothesis before revealing yours when practical.
- Explain why the chosen design fits the codebase.
- Highlight important changes and end with a short learning summary.`;
}

function workflowPrompt(mode: LearningMode): string {
	return `${BASE_RULES}\n\n${learningRules(mode)}`;
}

function updateStatus(ctx: ExtensionContext, mode: LearningMode): void {
	ctx.ui.setStatus("proofcraft", `proofcraft: auto · learn ${mode}`);
}

export default function proofcraft(pi: ExtensionAPI): void {
	let learningMode: LearningMode = "on";

	pi.on("before_agent_start", (event) => {
		event.systemPromptOptions.sections.my_workflow = workflowPrompt(learningMode);
	});

	pi.registerCommand("proofcraft", {
		description: "Show the active automatic development workflow",
		handler: async (_args, ctx) => {
			ctx.ui.notify(
				"Proofcraft is always active: Think (analyze/research/plan) → Build → Verify. " +
				`Learning mode: ${learningMode}.`,
				"info",
			);
		},
	});

	pi.registerCommand("learning", {
		description: "Set learning mode: on, off, or deep",
		handler: async (args, ctx) => {
			const requested = args.trim().toLowerCase();
			if (requested !== "on" && requested !== "off" && requested !== "deep") {
				ctx.ui.notify("Usage: /learning on|off|deep", "warning");
				return;
			}

			learningMode = requested;
			updateStatus(ctx, learningMode);
			ctx.ui.notify(`Learning mode: ${learningMode}`, "info");
		},
	});

	pi.on("session_start", (_event, ctx) => {
		updateStatus(ctx, learningMode);
	});

	pi.on("session_shutdown", (_event, ctx) => {
		ctx.ui.setStatus("proofcraft", undefined);
	});
}
