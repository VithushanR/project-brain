import { AlertIcon } from "./Icons";

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="panel flex flex-col items-start gap-4 rounded-2xl border-[#f0d4d1] bg-[#fff9f7] p-5 text-sm sm:flex-row">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff0ed] text-[#bd514a]"><AlertIcon size={18} /></span>
      <div className="flex-1"><p className="font-[750] text-[#8f3f3a]">We could not load this workspace</p><p className="mt-1 text-xs leading-6 text-[#876a67]">{message}</p>{onRetry && <button className="button-secondary mt-4 text-xs" onClick={onRetry} type="button">Try again</button>}</div>
    </div>
  );
}
