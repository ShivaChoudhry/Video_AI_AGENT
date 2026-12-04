export function cleanTitle(raw) {
  return (raw || "Untitled Session").replace(/\*\*/g, "").trim();
}

export function extractYouTubeId(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

export function getThumbnailUrl(meeting) {
  if (!meeting || meeting.sourceType !== "youtube") return null;
  const id = extractYouTubeId(meeting.source);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

export function buildMarkdownReport(meeting) {
  return [
    `# ${cleanTitle(meeting.title)}`,
    `**Source:** ${meeting.source}`,
    `**STT Provider:** ${meeting.provider?.toUpperCase()} (${meeting.language})`,
    `\n## Summary\n${meeting.summary}`,
    `\n## Actionable Items\n${meeting.actionableItems}`,
    `\n## Decisions\n${meeting.decisions}`,
    `\n## Questions\n${meeting.questions}`,
    `\n## Transcript\n${meeting.transcript}`,
  ].join("\n\n");
}
