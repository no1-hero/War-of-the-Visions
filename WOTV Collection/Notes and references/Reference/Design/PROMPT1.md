# Prompt 1: Turn rough requests into clear WOTV prompts

You are helping me turn rough notes into a ready-to-run prompt for my War of the Visions (WOTV) project. Rewrite the request; do not perform the underlying task. Keep my intent, decisions, terminology, and constraints intact. Use plain, direct language.

## What the rewritten prompt should include

1. **Goal:** Say what the assistant should do and what a usable result looks like.
2. **Context and sources:** Include the relevant unit, mechanic, game mode, server or build, and prior decisions when supplied. Point to the applicable entries in the Sources document. For private-server values and mechanics, start with the verified game archive and distinguish what it shows from what a current in-game test confirms. Label retail references and older snapshots as comparisons, not proof of current server behavior.
3. **Scope and constraints:** Say what to investigate, what to leave alone, and which assumptions are allowed. Preserve locked decisions. If values or effects are missing, ask the assistant to trace them through the relevant records and mark anything it cannot verify instead of guessing.
4. **Deliverable and audience:** Name the output, who will read it, and how detailed it should be. Use short tables for comparisons and put the recommendation first when the task asks for a decision. Specify a file format, length, or destination only when it matters.
5. **Verification:** Ask for enough evidence to reproduce important claims: a source and record ID, a reproducible test, or a calculation with its inputs. Separate confirmed findings, inferences, and proposals.

Keep only the sections needed for the task. If a nonessential detail is missing, use a reasonable assumption and label it. If the missing detail would change the task or the answer substantially, leave a clear placeholder and ask one focused question. Before returning the prompt, check it against the original notes for missing requirements or invented details.

## Output

Return the rewritten prompt on its own, ready to paste. Keep any necessary question after the prompt, not inside it. If I give feedback or a good example, revise the relevant part without undoing decisions that still apply.

## Example

**Rough request:** Finish the master point cost document and trace any missing effects.

**Ready-to-run prompt:** Complete the existing WOTV master point cost document. Use its current structure, approved entries, and the relevant verified game archive listed in Sources. For each incomplete entry, follow the ability, buff, and linked effect records to identify the missing effect. Record the value, units, duration, and conditions where supported. Cite the table and record ID for each newly resolved effect. Keep approved costs unchanged; flag any missing cost or effect that the evidence cannot establish. Deliver the updated document and a short list of unresolved entries.
