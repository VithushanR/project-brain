"use client";

import { SparkIcon } from "./Icons";

export const OPEN_COPILOT_EVENT = "project-brain:open-copilot";

export function ProjectHeroCopilotButton() {
  function openCopilot() {
    window.dispatchEvent(new CustomEvent(OPEN_COPILOT_EVENT, {
      detail: { prompt: "Summarize this project and recommend next steps" },
    }));
  }

  return (
    <button className="button-primary whitespace-nowrap" onClick={openCopilot} type="button">
      <SparkIcon size={16} />
      Ask Copilot for next steps
    </button>
  );
}
