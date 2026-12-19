import { createWorker } from 'tesseract.js';

export async function recognizeText(imageDataUrl: string): Promise<string> {
  const worker = await createWorker('ind+eng');
  try {
    const result = await worker.recognize(imageDataUrl);
    return result.data.text.trim();
  } finally {
    await worker.terminate();
  }
}