import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../firebase/config';
import { compressImageToDataUrl } from '../utils/imageUtils';
import { createSafeId } from '../utils/formatters';

export async function uploadImageResilient(
  file: File,
  folderPath: string
): Promise<string> {
  const compressedDataUrl = await compressImageToDataUrl(file, 720, 0.74);

  try {
    const fileId = createSafeId('img');
    const storageRef = ref(storage, `${folderPath}/${fileId}.jpg`);
    const response = await fetch(compressedDataUrl);
    const blob = await response.blob();
    const uploadPromise = uploadBytes(storageRef, blob, {
      contentType: 'image/jpeg',
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Storage upload timeout')), 6000)
    );

    const snapshot = await Promise.race([uploadPromise, timeoutPromise]);
    const url = await getDownloadURL(snapshot.ref);
    if (url && url.length <= 119000) {
      return url;
    }
    return compressedDataUrl;
  } catch {
    return compressedDataUrl;
  }
}
