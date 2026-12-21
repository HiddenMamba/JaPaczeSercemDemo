import { useTranslations } from "next-intl";

interface DocumentItem {
  id: string;
  name: string;
  category: "financial" | "adoption" | "other";
  file: { filename_download: string; filesize: number; type: string };
  downloadUrl: string;
}

interface Props {
  documents: DocumentItem[];
}

const CATEGORY_ORDER = ["financial", "adoption", "other"] as const;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const FILE_ICON: Record<string, string> = {
  "application/pdf": "📄",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "📝",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "📊",
  "image/jpeg": "🖼️",
  "image/png": "🖼️",
  default: "📎",
};

export function DocumentList({ documents }: Props) {
  const t = useTranslations("about");

  const grouped = CATEGORY_ORDER.reduce<Record<string, DocumentItem[]>>((acc, cat) => {
    const items = documents.filter((d) => d.category === cat);
    if (items.length > 0) acc[cat] = items;
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      {Object.entries(grouped).map(([cat, items]) => (
        <section key={cat} aria-labelledby={`doc-cat-${cat}`}>
          <h3 id={`doc-cat-${cat}`} className="eyebrow mb-3 font-sans font-semibold" style={{ letterSpacing: "0.08em" }}>
            {t(`category_${cat}` as "category_financial" | "category_adoption" | "category_other")}
          </h3>
          <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-xl)] border border-[var(--border-subtle)] overflow-hidden bg-[var(--surface-1)]">
            {items.map((doc) => (
              <a
                key={doc.id}
                href={doc.downloadUrl}
                download={doc.file.filename_download}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 px-4 py-3 bg-[var(--surface-1)] transition-colors motion-reduce:transition-none group doc-list-row active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                aria-label={`Pobierz dokument ${doc.name} (${formatSize(doc.file.filesize)})`}
              >
                <span className="text-2xl shrink-0" aria-hidden="true">
                  {FILE_ICON[doc.file.type] ?? FILE_ICON.default}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[var(--text-primary)] truncate">
                    {doc.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums">{formatSize(doc.file.filesize)}</p>
                </div>
                <span className="btn-secondary py-1.5 px-3 text-xs shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                  {t("download")} ↓
                </span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
