interface SharedHeaderProps {
  title: string;
  description: string;
}

export function SharedHeader({ title, description }: SharedHeaderProps) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
      <p className="truncate text-sm text-slate-400">{description}</p>
    </div>
  );
}
