import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Native: JSON dosyasını önbelleğe yazar ve paylaşım menüsünü açar. */
export async function exportJSON(filename: string, json: string): Promise<void> {
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  await file.write(json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: filename });
  }
}
