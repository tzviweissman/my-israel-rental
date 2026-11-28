# New Rules of Claude Code (RoboNuggets, Jay E) — nT_oMAIZ3P4

Method: full transcript from the YouTube transcript panel (user's Chrome; yt-dlp got a 429). No frames sampled: it is a talk-recap with slides and no design content. Credit: the ideas are Lydia Hallie's (Anthropic) talk "Rethinking Claude Code Best Practices"; Jay only recaps it. 11:49, published 25 Nov 2026.

## The one idea
Five habits from the old, weaker models are now outdated. Take yourself out of the loop: steer less, approve less, hard-block only what can't be undone, verify with a separate reviewer, and let one master session start the others.

## Mechanics (narration only)
1. **Steering.** Use the newest model; Opus 5.5 on *medium* effort is the best value. Strip shouting ("IMPORTANT", "NEVER" in caps) from CLAUDE.md and skills: new models over-obey it and give worse output. Run `/doctor prompt audit` to find lines the model no longer needs (asks approval first).
2. **Approving.** Auto mode (a built-in checker passes safe steps and stops risky ones) sits between "click yes forever" and `--dangerously-skip-permissions`. Anthropic's numbers: people catch a dangerous command ~14% of the time, auto mode blocks ~89%; about 1 in 10 still gets through.
3. **Disapproving.** Put hard rules in `permissions.deny` in `.claude/settings.json`. A deny match never reaches the classifier. Test: "if Claude gets this wrong once, can you take it back?" No means deny rule (sending a newsletter to 100,000 people is the example). Prompt Claude to interview you to build the list.
4. **Verifying.** Every big task prompt gets (a) a plain-words definition of done, (b) a check per sub-task, (c) the real output of each check shown. Then a *separate reviewer agent* (new session that didn't write the work) checks against the brief, because the author session has talked itself into its choices. Anthropic has Claude review every PR first. Review by risk: typos agent-only, customer-facing a human, money/legal several people.
5. **Starting sessions.** One master session starts, reads and re-sends the other sessions. Two models: coordinator judges, threads do work (Lydia: Fable coordinator, Opus 5.5 threads). Budget version: Opus coordinator, Sonnet/low-effort Opus threads, or `/advisor` set to Fable so workers consult it before committing to an approach, when stuck, and before calling a task done.

## Discount
- Funnel: free "PDF guide" via Skool, RoboNuggets Premium at 50% off (Black Friday), Rubric and Rendo products. The PDF is just these tips; nothing here needs it.
- The 30,000 changes a day and "viral, 1M views" claims are stated, not shown. The 14% / 89% / 1-in-10 figures are quoted from Anthropic's talk, not measured by Jay.
- Nothing on cost, or on what auto mode does when it is wrong on a production database.

## What it means here
Checked against our setup, 27 Nov 2026:
- **No deny list exists.** `~/.claude/settings.json` has no `permissions.deny` (only a PreToolUse ad-gate hook); the repo's `.claude/settings.json` is absent and `settings.local.json` is `{}`. Our hard rules (never `git push`, never deploy, never print `.env`, never `--no-verify`, no production Atlas writes) live only as prose in CLAUDE.md, so they depend on the model obeying. This is the highest-value item.
- **Reviewer agent: partly there.** We have commit hooks and check scripts, and a rule to review pages before showing them, but no standing "fresh session reviews before done" step for code changes. The Fable/Opus split we already use (ideas on Fable, build on Opus) is the coordinator/worker pattern.
- **Shouting in CLAUDE.md: mostly fine.** About 23 "never/Never" lines, almost all explaining a past incident and why, which is the form the talk endorses. No all-caps "IMPORTANT/MUST". A prompt audit could still trim a few.
- **Verification trio** matches our "verify before claiming done" rules; adding "definition of done + check per task" to the build skill's brief template is cheap.
- **Master session:** the app already has start_session / linked sessions, so this is available now.
