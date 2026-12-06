"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/controls";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

const TAGS = ["travel", "exams", "sleep", "stress", "equipment", "nutrition", "illness", "work"];

export function NoteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useStore((s) => s.addNote);
  const notify = useUI((s) => s.notify);
  const openSheet = useUI((s) => s.open);
  const [text, setText] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  return (
    <Sheet open={open} onClose={onClose} title="Add a note" description="Travel, exams, new boots, a bad night. Context the numbers can't see.">
      <TextArea label="What happened?" data-autofocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Drove four hours to the away fixture." />
      <div className="py-2">
        <div className="text-[15px] font-medium">Tags</div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {TAGS.map((t) => (
            <button key={t} type="button" aria-pressed={tags.includes(t)}
              onClick={() => setTags((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))}
              className={cn("h-8 rounded-full border px-3 text-[13px]", tags.includes(t) ? "border-ink bg-ink text-on-ink" : "border-line bg-card text-ink-2 hover:text-ink")}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <Button size="lg" className="mt-5 w-full" disabled={!text.trim()} onClick={() => {
        add(text.trim(), tags);
        notify("Note saved");
        setText(""); setTags([]);
        onClose();
      }}>
        Save note
      </Button>
      <button onClick={() => openSheet("pain")} className="mt-3 w-full py-2 text-center text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline">
        Logging pain instead? Open the pain log
      </button>
    </Sheet>
  );
}
