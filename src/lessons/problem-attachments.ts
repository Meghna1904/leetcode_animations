import { maxImageBytes } from '../../shared/question-images.js';

interface Attachment {
  id: string;
  name: string;
  src: string;
}

interface GalleryOptions {
  list: () => Attachment[];
  add: (files: File[]) => Promise<number>;
  remove: (id: string) => boolean;
}

export async function encodeImage(file: Blob, limit = maxImageBytes) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  let output = file;
  if (file.size > limit) {
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image resizing is unavailable.');
      let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      let quality = 0.84;
      for (let attempt = 0; attempt < 12; attempt++) {
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
        if (!blob) break;
        output = blob;
        if (blob.size <= limit) break;
        if (quality > 0.56) quality -= 0.1;
        else {
          scale *= 0.8;
          quality = 0.84;
        }
      }
    } finally {
      bitmap.close();
    }
  }
  if (output.size > limit) throw new Error('This image is too large to save. Try a smaller image.');
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result)));
    reader.addEventListener('error', () => reject(new Error('Could not read the image.')));
    reader.readAsDataURL(output);
  });
}

export function createGallery(form: HTMLElement, options: GalleryOptions) {
  const root = document.createElement('section');
  root.className = 'question-attachments';
  root.setAttribute('aria-label', 'Problem images');
  root.tabIndex = 0;
  const heading = document.createElement('h3');
  heading.textContent = 'Problem images';
  const hint = document.createElement('p');
  hint.textContent = 'Paste an image into the note or choose a local image.';
  const choose = document.createElement('button');
  choose.className = 'learning-button';
  choose.type = 'button';
  choose.textContent = 'Add images';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/webp,image/gif';
  input.multiple = true;
  input.hidden = true;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'question-attachment-status';
  const list = document.createElement('ul');
  root.append(heading, hint, choose, input, status, list);

  function refresh() {
    list.replaceChildren(...options.list().map(({ id, src, name }) => {
      const item = document.createElement('li');
      const image = document.createElement('img');
      image.src = src;
      image.alt = name || 'Pasted problem image';
      image.loading = 'lazy';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'learning-button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove image ${name}`);
      remove.addEventListener('click', () => {
        if (!options.remove(id)) return;
        status.textContent = 'Image removed.';
        choose.focus();
      });
      item.append(image, remove);
      return item;
    }));
  }

  async function add(files: File[]) {
    status.textContent = 'Saving images…';
    try {
      const count = await options.add(files);
      if (count) status.textContent = count === 1 ? 'Image saved.' : `${count} images saved.`;
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Could not save the images.';
    }
  }

  choose.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    input.value = '';
    if (files.length) void add(files);
  });
  form.addEventListener('paste', event => {
    const paste = event as ClipboardEvent;
    const items = [...(paste.clipboardData?.items ?? [])];
    const files = items.filter(item => item.type.startsWith('image/')).map(item => item.getAsFile()).filter(file => file !== null);
    if (!files.length) files.push(...[...(paste.clipboardData?.files ?? [])].filter(file => file.type.startsWith('image/')));
    if (!files.length) return;
    paste.preventDefault();
    void add(files);
  });
  refresh();
  return { root, refresh };
}
