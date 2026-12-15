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
      if (img.naturalWidth !== 512 || img.naturalHeight !== h) throw Error('Nieprawidłowy rozmiar WebP');
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return async (p, signal) => {
    const [art, name] = await Promise.all([
      image(p.id, 'aura', 512, signal),
      image(p.id, 'name', p.style === 'pieces' ? 110 : 128, signal),
    ]);
    return { art, name };
  };
}
