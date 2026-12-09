import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  h1: (props) => <h2 className="mt-8 mb-3 text-2xl font-bold tracking-tight first:mt-0" {...props} />,
  h2: (props) => <h2 className="mt-8 mb-2.5 text-[1.375rem] leading-snug font-bold tracking-tight first:mt-0" {...props} />,
  h3: (props) => <h3 className="mt-6 mb-2 text-lg font-semibold first:mt-0" {...props} />,
  h4: (props) => <h4 className="mt-5 mb-1.5 font-semibold first:mt-0" {...props} />,
  p: (props) => <p className="mb-3.5 last:mb-0" {...props} />,
  ul: (props) => <ul className="mb-3.5 list-disc space-y-1 pl-6" {...props} />,
  ol: (props) => <ol className="mb-3.5 list-decimal space-y-1 pl-6" {...props} />,
  a: (props) => <a className="underline underline-offset-3" target="_blank" rel="noopener noreferrer" {...props} />,
  blockquote: (props) => <blockquote className="mb-3.5 border-l-3 border-border pl-3.5 text-muted-foreground" {...props} />,
  pre: (props) => <pre className="mb-3.5 overflow-x-auto rounded-lg bg-muted px-4 py-3.5 text-[13px] leading-relaxed [&_code]:bg-transparent [&_code]:p-0" {...props} />,
  code: (props) => <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.88em]" {...props} />,
  hr: (props) => <hr className="my-6 border-border" {...props} />,
  img: ({ alt, ...props }) => (
    // eslint-disable-next-line @next/next/no-img-element -- remote article images of unknown size
    <img alt={alt ?? ""} className="my-2 h-auto max-w-full rounded-md" loading="lazy" {...props} />
  ),
  table: (props) => (
    <div className="mb-3.5 overflow-x-auto">
      <table className="w-full border-collapse text-sm [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left" {...props} />
    </div>
  ),
};

export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div className="text-[15px] leading-7 [overflow-wrap:anywhere]">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
