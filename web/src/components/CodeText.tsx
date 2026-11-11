/** Preserve the public code as text, allowing a line break only after a hyphen. */
export function CodeText({ code }: { code: string }) {
  return <>{code.split('-').flatMap((part, i) => i === 0 ? [part] : ['-', <wbr key={i} />, part])}</>;
}
