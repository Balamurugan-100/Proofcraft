import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

type LearningMode = "on" | "off" | "deep";

const AUTONOMOUS_WARNING = `STOP. You are asking Craft to remove the planning approval gate.

That is how developers ship code they do not understand. Do not use autonomous mode because you are impatient or avoiding the work. Use it only when the task is already well understood and your urgency genuinely outweighs the learning opportunity.

You still own the result. You must review the final diff, verification evidence, and remaining risks.

If you cannot accept that responsibility, cancel autonomous mode and return to the normal flow.`;

const BASE_RULES = `You are operating under a dedicated development workflow. The developer should describe a task once; automatically move through the workflow without asking them to manually switch modes.

Workflow:
1. THINK: Analyze the repository and relevant architecture, research official references when needed, identify success criteria, and produce a concise plan.
2. BUILD: Implement the smallest suitable change. In normal mode, wait for developer approval after Think. In autonomous mode, proceed without that approval gate. Do not silently expand scope.
3. VERIFY: Run targeted checks, inspect the final diff, and report exact evidence, failures, skipped checks, and remaining risks.

Think is read-only with respect to project files. Harmless inspection and reproduction commands are allowed.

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
- Never claim completion or verification without fresh evidence.

Code quality:
- Reuse existing methods, abstractions, utilities, and project conventions before creating new ones.
- Inspect callers and tests before changing shared code.
- Justify every new dependency, wrapper, helper, or abstraction.
- Keep the diff minimal and avoid unrelated formatting, cleanup, or refactoring.
- Remove temporary or dead code before finishing.

Pull requests:
- Keep each PR focused on one clear outcome.
- Include only files required for that outcome.
- Do not bundle opportunistic refactors or unrelated fixes.
- Describe the problem, cause, fix, verification evidence, and known gaps.`;

function learningRules(mode: LearningMode): string {
	if (mode === "off") {
		return "Learning mode is off. Keep explanations concise, but preserve correctness and verification rules.";
	}

	const depth = mode === "deep" ? "Ask an extra follow-up question when it helps." : "Do not add extra teaching unless it helps.";
	return `Learning mode is on. Teach without overwhelming the developer:
- Think first: ask what the developer expects before explaining when practical.
- Teach at the decision point: explain only the concept needed now.
- Let the developer reason: ask for a prediction or explain-back when useful.
- Verify and reflect: end with what changed, why it works, and what was learned.
- ${depth}`;
}

function autonomousRules(enabled: boolean): string {
	if (!enabled) {
		return "Autonomous mode is OFF. After Think, ask for approval before non-trivial implementation.";
	}

	return `Autonomous mode is ON for this task only.
- Do not wait for plan approval after Think.
- Continue through the approved-by-you plan without unnecessary pauses.
- Before each meaningful step, announce a concise [THINK], [BUILD], or [VERIFY] action and its purpose.
- After each meaningful step, report the result or evidence in one or two lines.
- Show what files, commands, and checks you are using without dumping private chain-of-thought.
- Pause for ambiguity, material scope changes, destructive actions, external side effects, or failed verification with no safe next step.
- Return to normal mode when this task completes or stops.`;
}

function workflowPrompt(mode: LearningMode, autonomous: boolean): string {
	return `${BASE_RULES}\n\n${autonomousRules(autonomous)}\n\n${learningRules(mode)}`;
}

function updateStatus(ctx: ExtensionContext, mode: LearningMode, autonomous: boolean): void {
	const autonomy = autonomous ? "autonomous" : "approval";
	ctx.ui.setStatus("craft", `craft: ${autonomy} · learn ${mode}`);
}

export default function craft(pi: ExtensionAPI): void {
	let learningMode: LearningMode = "on";
	let autonomousMode = false;

	pi.on("before_agent_start", (event) => {
		event.systemPromptOptions.sections.craft = workflowPrompt(learningMode, autonomousMode);
	});

	pi.registerCommand("craft", {
		description: "Show the active Craft workflow",
		handler: async (_args, ctx) => {
			const mode = autonomousMode ? "autonomous" : "approval-gated";
			ctx.ui.notify(`Craft is active in ${mode} mode. Learning mode: ${learningMode}.`, "info");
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
			updateStatus(ctx, learningMode, autonomousMode);
			ctx.ui.notify(`Learning mode: ${learningMode}`, "info");
		},
	});

	pi.registerCommand("autonomous", {
		description: "Request autonomous execution for the current task",
		handler: async (args, ctx) => {
			const requested = args.trim().toLowerCase();
			if (requested === "off") {
				autonomousMode = false;
				updateStatus(ctx, learningMode, autonomousMode);
				ctx.ui.notify("Autonomous mode disabled. Approval is required again.", "info");
				return;
			}

			if (requested !== "on") {
				ctx.ui.notify("Usage: /autonomous on|off", "warning");
				return;
			}

			const accepted = await ctx.ui.confirm("Enable autonomous mode?", AUTONOMOUS_WARNING);
			if (!accepted) {
				ctx.ui.notify("Autonomous mode rejected. Stay in the normal learning flow.", "info");
				return;
			}

			autonomousMode = true;
			updateStatus(ctx, learningMode, autonomousMode);
			ctx.ui.notify("Autonomous mode enabled for this task only.", "warning");
		},
	});

	pi.on("tool_execution_start", (event, ctx) => {
		ctx.ui.setStatus("craft", `craft: ${event.toolName}…`);
	});

	pi.on("tool_execution_end", (_event, ctx) => {
		updateStatus(ctx, learningMode, autonomousMode);
	});

	pi.on("session_start", (_event, ctx) => {
		autonomousMode = false;
		updateStatus(ctx, learningMode, autonomousMode);
	});

	pi.on("session_shutdown", (_event, ctx) => {
		ctx.ui.setStatus("craft", undefined);
	});
}
