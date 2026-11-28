export default function Hero({ photo, title, sub }: { photo: { src: string; page: string } | null; title: string; sub?: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 to-teal-900 text-white">
      {photo && <img src={photo.src} alt={title} className="absolute inset-0 h-full w-full object-cover opacity-60" loading="lazy" />}
      <div className="relative bg-gradient-to-t from-black/60 to-transparent p-8 pt-32 sm:pt-44">
        <h1 className="text-3xl font-extrabold sm:text-5xl">{title}</h1>{sub && <p className="mt-2 max-w-2xl text-base text-white/90">{sub}</p>}
        {photo && <p className="mt-3 text-[11px] text-white/80">Photo via <a className="underline" href={photo.page}>Wikipedia / Wikimedia Commons</a> (free licences, see page for attribution)</p>}
      </div>
    </div>);
}
