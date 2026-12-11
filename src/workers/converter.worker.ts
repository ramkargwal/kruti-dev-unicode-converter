import { krutiDevToUnicode, unicodeToKrutiDev } from '../utils/converter';

export interface ConvertWorkerRequest {
  id: number;
  direction: 'toUnicode' | 'toKrutiDev';
  text: string;
}

export interface ConvertWorkerResponse {
  id: number;
  direction: 'toUnicode' | 'toKrutiDev';
  result: string;
}

self.onmessage = (event: MessageEvent<ConvertWorkerRequest>) => {
  const { id, direction, text } = event.data;
  const result =
    direction === 'toUnicode' ? krutiDevToUnicode(text) : unicodeToKrutiDev(text);

  const response: ConvertWorkerResponse = {
    id,
    direction,
    result,
  };
  self.postMessage(response);
};
