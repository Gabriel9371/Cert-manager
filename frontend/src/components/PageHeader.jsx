export default function PageHeader({ title, description, children }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0">
        <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
          {title}
        </h2>
        {description && (
          <p className="mt-3 max-w-[70ch] text-base text-muted">{description}</p>
        )}
      </div>
      {children}
    </header>
  )
}
