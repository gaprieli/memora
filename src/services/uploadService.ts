import * as ImagePicker from 'expo-image-picker';
import { IMGBB_API_KEY } from '@env';

export interface SelectedImage { uri: string; base64: string; mimeType?: string | null; }

async function requestCamera(): Promise<SelectedImage[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new Error('Permita o acesso à câmera para registrar esta lembrança.');
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1, base64: true });
  if (result.canceled) return [];
  const asset = result.assets[0];
  return asset?.base64 ? [{ uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType }] : [];
}

async function requestGallery(multiple: boolean, limit: number): Promise<SelectedImage[]> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error('Permita o acesso à galeria para selecionar fotos.');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], quality: 1, base64: true,
    allowsMultipleSelection: multiple, selectionLimit: multiple ? limit : 1,
  });
  if (result.canceled) return [];
  return result.assets.filter((asset) => Boolean(asset.base64)).map((asset) => ({ uri: asset.uri, base64: asset.base64 ?? '', mimeType: asset.mimeType }));
}

export async function selectImages(source: 'camera' | 'gallery', multiple = true, limit = 6): Promise<SelectedImage[]> {
  return source === 'camera' ? requestCamera() : requestGallery(multiple, limit);
}

function getProviderError(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object' || !('error' in payload)) return undefined;
  const error = payload.error;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object') {
    const message = 'message' in error && typeof error.message === 'string' ? error.message : undefined;
    const code = 'code' in error && (typeof error.code === 'string' || typeof error.code === 'number')
      ? String(error.code)
      : undefined;
    if (message) return code ? `${message} (código ${code})` : message;
  }
  return undefined;
}

function normalizeImageData(image: string): string {
  return image.replace(/^data:[^,]*;base64,/i, '').replace(/\s/g, '');
}

function uploadErrorMessage(status: number, detail?: string): string {
  const normalizedDetail = detail?.toLowerCase() ?? '';
  if (normalizedDetail.includes('invalid api key') || normalizedDetail.includes('unauthorized')) {
    return 'A chave do serviço de imagens foi recusada. Verifique a configuração IMGBB_API_KEY e reinicie o Expo.';
  }
  if (/limit|quota|maximum|too large|size/.test(normalizedDetail)) {
    return 'O serviço de imagens recusou o arquivo por limite de tamanho ou cota. Tente uma imagem menor ou verifique a cota da conta.';
  }
  return `O serviço de imagens recusou o envio (HTTP ${status})${detail ? `: ${detail}` : '.'}`;
}

async function sendImage(image: string, filename: string): Promise<string> {
  if (!IMGBB_API_KEY) {
    throw new Error('O serviço de imagens não está configurado. Configure IMGBB_API_KEY e reinicie o Expo.');
  }
  const imageData = normalizeImageData(image);
  if (!imageData) throw new Error('O arquivo de imagem está vazio. Selecione outra foto.');
  if (imageData.length * 0.75 > 32 * 1024 * 1024) {
    throw new Error('A imagem ultrapassa o limite de 32 MB do serviço. Escolha um arquivo menor.');
  }
  const body = new FormData();
  body.append('image', imageData);
  body.append('name', filename);
  let response: Response;
  try {
    response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, { method: 'POST', body });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Não foi possível conectar ao serviço de imagens. Verifique sua internet e tente novamente.');
    }
    throw error;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`O serviço de imagens retornou uma resposta inválida (HTTP ${response.status}).`);
  }

  const providerError = getProviderError(payload);
  if (!response.ok) throw new Error(uploadErrorMessage(response.status, providerError));
  if (
    typeof payload !== 'object' || payload === null ||
    !('data' in payload) || typeof payload.data !== 'object' || payload.data === null ||
    !('url' in payload.data) || typeof payload.data.url !== 'string'
  ) {
    throw new Error(providerError
      ? uploadErrorMessage(response.status, providerError)
      : 'O serviço de imagens não retornou o endereço da foto. Tente novamente.');
  }
  return payload.data.url;
}

export async function uploadImage(base64: string, mimeType?: string | null): Promise<string> {
  const resolvedMimeType = mimeType ?? (base64.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg');
  const extension = resolvedMimeType === 'image/png' ? 'png' : 'jpg';
  return sendImage(base64, `memora.${extension}`);
}

export async function uploadImages(images: SelectedImage[]): Promise<string[]> {
  const urls: string[] = [];
  for (const image of images) {
    const mimeType = image.mimeType ?? (image.base64.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg');
    const extension = mimeType === 'image/png' ? 'png' : 'jpg';
    urls.push(await sendImage(image.base64, `memora.${extension}`));
  }
  return urls;
}
