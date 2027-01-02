/** When the lines under it were said. */
export function ChatTime({ children }: { children: string }) {
  return <p className="self-center py-3 text-xs text-ink-400 tabular-nums">{children}</p>;
}
