import * as Crypto from 'expo-crypto';

// Polyfill crypto.getRandomValues for uuid on React Native
if (typeof global.crypto !== 'object') {
  global.crypto = {} as any;
}

if (typeof global.crypto.getRandomValues !== 'function') {
  global.crypto.getRandomValues = function getRandomValues<T extends ArrayBufferView>(array: T): T {
    // expo-crypto only supports Uint8Array
    if (!(array instanceof Uint8Array)) {
      throw new Error('Only Uint8Array is supported');
    }

    const bytes = Crypto.getRandomBytes(array.length);
    array.set(bytes);
    return array;
  };
}

export {};
