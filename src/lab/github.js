// This adapter is only used in the test userscript.
export function githubTextures(read) {
  async function image(id, file, h, signal) {
    const bytes = await read('assets/' + id + '/' + file + '.webp', signal);
    signal.throwIfAborted();
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      signal.throwIfAborted();
      if (img.naturalWidth !== 256 || img.naturalHeight !== h) throw Error('Nieprawidłowy rozmiar WebP');
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return async (p, signal, withNames = true, previous) => {
    const [art, name] = await Promise.all([
      previous?.art ?? image(p.id, 'aura', 256, signal),
      previous?.name ?? (withNames ? image(p.id, 'name', p.style === 'pieces' ? 55 : 64, signal) : null),
    ]);
    return { art, name };
  };
}
