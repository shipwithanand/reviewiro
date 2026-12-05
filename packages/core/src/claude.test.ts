import { describe, expect, it, vi } from "vitest";
import { type ClaudeMessagesClient, DEFAULT_DRAFT_MODEL, createClaudeDraftModel } from "./claude";

function fakeClient(response: { stop_reason: string; content: { type: string; text?: string }[] }) {
  const create = vi.fn(async () => response);
  return { client: { beta: { messages: { create } } } as unknown as ClaudeMessagesClient, create };
}

const request = { system: "Rules", messages: [{ role: "user" as const, content: "Review" }] };

describe("createClaudeDraftModel", () => {
  it("sends the prompt to the latest model and returns the reply text", async () => {
    const { client, create } = fakeClient({
      stop_reason: "end_turn",
      content: [{ type: "thinking" }, { type: "text", text: "  Thanks so much!  " }],
    });
    const model = createClaudeDraftModel({ client });

    await expect(model(request)).resolves.toBe("Thanks so much!");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: DEFAULT_DRAFT_MODEL,
        system: "Rules",
        messages: request.messages,
        fallbacks: "default",
      }),
    );
  });

  it("returns null when the model declines", async () => {
    const { client } = fakeClient({ stop_reason: "refusal", content: [] });
    await expect(createClaudeDraftModel({ client })(request)).resolves.toBeNull();
  });

  it("can use another model", async () => {
    const { client, create } = fakeClient({ stop_reason: "end_turn", content: [{ type: "text", text: "Hi" }] });
    await createClaudeDraftModel({ client, model: "claude-sonnet-5-5" })(request);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ model: "claude-sonnet-5-5" }));
  });
});
