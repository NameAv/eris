// Eris's thinking on the server: Claude decides her next moment and writes her journal.
// If there's no key, or a call fails, mind.js falls back to her offline brain for that tick.

import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM, DECISION_SCHEMA, REFLECT_SCHEMA, promptFor } from "./public/mind.js";

export const MODEL = process.env.ERIS_MODEL || "claude-opus-5-5";
// Her ticks are small moments: low effort keeps them quick and cheap. The nightly journal
// gets more thought.
export const TICK_EFFORT = process.env.ERIS_EFFORT || "low";
export const REFLECT_EFFORT = process.env.ERIS_REFLECT_EFFORT || "medium";
// Server-side refusal fallback: Opus 5.5 and Sonnet 5.5 can use it, Haiku can't.
const FALLBACK = /^claude-(opus|sonnet|fable)/.test(MODEL);

export function makeBrain({ client, log = console } = {}) {
  client ??= new Anthropic();   // reads ANTHROPIC_API_KEY, or an `ant auth login` sign-in
  async function ask(prompt, schema, effort, maxTokens) {
    const params = {
      model: MODEL,
      max_tokens: maxTokens,
      // the system prompt never changes, so it's cached and later ticks read it cheaply
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: prompt }],
      output_config: { effort, format: { type: "json_schema", schema } },
    };
    const res = FALLBACK
      ? await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
      : await client.messages.create(params);
    if (res.stop_reason === "refusal") throw new Error("declined");
    if (res.stop_reason === "max_tokens") throw new Error("cut off");
    const text = res.content.find(b => b.type === "text")?.text;
    if (!text) throw new Error("no answer");
    const u = res.usage || {};
    log.info?.(`[brain] ${MODEL} in=${u.input_tokens} cached=${u.cache_read_input_tokens ?? 0} out=${u.output_tokens}`);
    return JSON.parse(text);
  }

  return {
    think: perception => ask(promptFor(perception), DECISION_SCHEMA, TICK_EFFORT, 4000),
    reflect: prompt => ask(prompt, REFLECT_SCHEMA, REFLECT_EFFORT, 8000),
  };
}
